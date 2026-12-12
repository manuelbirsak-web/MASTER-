import fs from "node:fs/promises";
import path from "node:path";
import { parseThreadPage, detectChallenge, threadPageUrl, THREAD_BASE } from "./parser.js";
import { getApprovedSource, readSourceRegistry } from "./source-registry.js";

function readArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) continue;
    const key = argv[i].slice(2);
    out[key] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
  }
  return out;
}
const args = readArgs(process.argv.slice(2));
const integer = (name, fallback, min, max) => {
  const n = Number(args[name] ?? fallback);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`Invalid --${name}: expected integer ${min}..${max}`);
  return n;
};
const start = integer("start", 1, 1, 10000);
const end = integer("end", 39, start, 10000);
const delayMs = integer("delay-ms", 1800, 1000, 60000);
const timeoutMs = integer("timeout-ms", 25000, 1000, 120000);
const retries = integer("retries", 2, 0, 3);
const dryRun = args["dry-run"] === "true";
const force = args.force === "true";
const baseUrl = args.url || THREAD_BASE;
const requestedUrl = new URL(baseUrl);
const sourceId = args["source-id"];
if (!sourceId) throw new Error("Crawl blocked: every source, including the legacy thread, requires a registered and approved --source-id.");
const registry = await readSourceRegistry();
const approvedSource = getApprovedSource(registry, sourceId);
const targetPostId = args["post-id"] || "";
if (targetPostId && !/^\d+$/.test(targetPostId)) throw new Error("Invalid --post-id: expected numeric ViperGirls post ID.");
if (approvedSource.targetPostId && targetPostId !== String(approvedSource.targetPostId)) {
  throw new Error("This registered source is scoped to post " + approvedSource.targetPostId + "; pass the matching --post-id.");
}
if (approvedSource.targetPostId && requestedUrl.searchParams.get("p") !== String(approvedSource.targetPostId)) {
  throw new Error("The --url for this source must include ?p=" + approvedSource.targetPostId + " so the exact post page is fetched.");
}
if (requestedUrl.protocol !== "https:" || requestedUrl.hostname.toLowerCase() !== approvedSource.host.toLowerCase()) {
  throw new Error("Requested URL must use HTTPS and match the approved source registry host.");
}
if (approvedSource.threadPath && (requestedUrl.pathname.endsWith("/") ? requestedUrl.pathname.slice(0, -1) : requestedUrl.pathname) !== (String(approvedSource.threadPath).endsWith("/") ? String(approvedSource.threadPath).slice(0, -1) : String(approvedSource.threadPath))) {
  throw new Error("Requested URL path does not match the exact owner-approved thread path.");
}
if (!args["public-output"] || !args.output) {
  throw new Error("Provide the shared catalog paths with --output and --public-output.");
}
const privateOutput = path.resolve(args.output);
const publicOutput = path.resolve(args["public-output"]);
const stagingRoot = path.resolve("staging", sourceId);
const isSharedCatalog = privateOutput === path.resolve("data") && publicOutput === path.resolve("public/data");
const isIsolatedStaging = privateOutput === path.join(stagingRoot, "data") && publicOutput === path.join(stagingRoot, "public/data");
if (!isSharedCatalog && !isIsolatedStaging) {
  throw new Error("Ingestion is limited to the shared catalog paths or the exact per-source staging paths.");
}

const USER_AGENT = "TokyoDollGalleryIndex/1.2 (public-link-indexing; no-media-download)";
const canonicalThreadUrl = new URL(baseUrl);
canonicalThreadUrl.searchParams.delete("p");
canonicalThreadUrl.searchParams.delete("page");
canonicalThreadUrl.hash = "";
const sourceThreadUrl = canonicalThreadUrl.href;
const baseDir = path.resolve(args.output);
const publicDataDir = path.resolve(args["public-output"]);
const publicPagesDir = path.join(publicDataDir, "pages");
const catalogPath = path.join(baseDir, "catalog.json"); // local canonical state; public output is chunked
const manifestPath = path.join(publicDataDir, "catalog.json");
const checkpointPath = path.join(baseDir, "checkpoints", `${sourceId}.json`);
const logPath = path.join(baseDir, "crawl-log.json");

await fs.mkdir(baseDir, { recursive: true });
await fs.mkdir(path.dirname(checkpointPath), { recursive: true });
await fs.mkdir(publicPagesDir, { recursive: true });

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, "utf8")); }
  catch (error) { if (error.code === "ENOENT") return fallback; throw error; }
}
async function atomicJson(file, value) {
  const temp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(value, null, 2) + "\n", "utf8");
  await fs.rename(temp, file);
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function pageUrl(page) { return threadPageUrl(page, baseUrl); }

async function fetchPage(url) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": USER_AGENT },
        redirect: "follow", signal: AbortSignal.timeout(timeoutMs)
      });
      const html = await response.text();
      if (response.status >= 500 && attempt < retries) {
        await sleep(Math.min(30000, 1000 * (2 ** attempt)));
        continue;
      }
      return { response, html };
    } catch (error) {
      lastError = error;
      if (attempt >= retries) break;
      await sleep(Math.min(30000, 1000 * (2 ** attempt)));
    }
  }
  throw lastError || new Error("Fetch failed after retries");
}

async function loadPublishedCatalog() {
  const manifest = await readJson(manifestPath, null);
  if (!manifest || !Array.isArray(manifest.pageFiles)) return null;
  const pageItems = [];
  for (const relativeFile of manifest.pageFiles) {
    const file = path.resolve(publicDataDir, relativeFile);
    if (!file.startsWith(publicPagesDir + path.sep)) throw new Error("Invalid page file path in catalog manifest.");
    const pageData = await readJson(file, null);
    if (!pageData || !Array.isArray(pageData.items)) throw new Error(`Missing or invalid catalog page chunk: ${relativeFile}`);
    pageItems.push(...pageData.items);
  }
  return { schemaVersion: 1, sourceThreads: manifest.sourceThreads || [manifest.sourceThread].filter(Boolean), items: pageItems, updatedAt: manifest.generatedAt };
}

async function publishCatalogChunks(catalog) {
  const grouped = new Map();
  for (const item of catalog.items) {
    const page = Number(item.sourcePage);
    if (!Number.isInteger(page) || page < 1 || page > 10000) continue;
    if (!grouped.has(page)) grouped.set(page, []);
    grouped.get(page).push(item);
  }

  const pageFiles = [];
  for (const [page, items] of [...grouped.entries()].sort((a, b) => a[0] - b[0])) {
    const filename = `page-${String(page).padStart(5, "0")}.json`;
    await atomicJson(path.join(publicPagesDir, filename), { schemaVersion: 1, sourcePage: page, items });
    pageFiles.push(`pages/${filename}`);
  }

  const directCount = catalog.items.filter(item => item.originalKind === "direct-image").length;
  const viewerCount = catalog.items.filter(item => item.originalKind === "image-viewer").length;
  const models = new Set(catalog.items.map(item => item.model).filter(Boolean));
  const sets = new Set(catalog.items.map(item => item.set).filter(Boolean));
  const manifest = {
    schemaVersion: 1,
    sourceThreads: catalog.sourceThreads || [...new Set(catalog.items.map(item => item.sourceThread).filter(Boolean))],
    generatedAt: new Date().toISOString(),
    itemCount: catalog.items.length,
    directImageCount: directCount,
    viewerLinkCount: viewerCount,
    modelCount: models.size,
    setCount: sets.size,
    pageFiles
  };
  await atomicJson(manifestPath, manifest);
  return manifest;
}

let catalog = await readJson(catalogPath, null);
if (!catalog) catalog = await loadPublishedCatalog();
if (!catalog) catalog = { schemaVersion: 1, sourceThreads: [], items: [] };
let checkpoint = await readJson(checkpointPath, { schemaVersion: 1, sourceId, sourceThread: baseUrl, completedPages: [], stopped: false });
let log = await readJson(logPath, []);
if (checkpoint.sourceId !== sourceId || checkpoint.sourceThread !== baseUrl) {
  if (!force) throw new Error("This source checkpoint belongs to a different source/thread. Use a new source ID or --force to reset only this source checkpoint.");
  checkpoint = { schemaVersion: 1, sourceId, sourceThread: baseUrl, completedPages: [], stopped: false };
  log = [];
}
if (force) {
  checkpoint = { schemaVersion: 1, sourceId, sourceThread: baseUrl, completedPages: [], stopped: false };
  log = [];
}
if (!catalog.sourceThreads) catalog.sourceThreads = catalog.sourceThread ? [catalog.sourceThread] : [];
if (!catalog.sourceThreads.includes(sourceThreadUrl)) catalog.sourceThreads.push(sourceThreadUrl);
checkpoint.emptyPhotoPages = Array.isArray(checkpoint.emptyPhotoPages) ? checkpoint.emptyPhotoPages : [];
let processed = 0;

for (let page = start; page <= end; page++) {
  if (checkpoint.completedPages.includes(page)) continue;
  const url = pageUrl(page);
  let response, html;
  try { ({ response, html } = await fetchPage(url)); }
  catch (error) {
    checkpoint.stopped = true;
    checkpoint.stopReason = `FETCH_ERROR: ${error.message}`;
    checkpoint.currentPage = page;
    log.push({ page, url, status: "FETCH_ERROR", message: error.message, at: new Date().toISOString() });
    if (!dryRun) { await atomicJson(checkpointPath, checkpoint); await atomicJson(logPath, log); }
    process.exitCode = 2; break;
  }

  const expectedTitle = approvedSource.targetModel ? new RegExp(approvedSource.targetModel, "i") : /Tokyo\s*Doll/i;
  const challenge = detectChallenge(html, response.status, expectedTitle);
  if (challenge || !response.ok) {
    const reason = challenge || `HTTP_${response.status}`;
    checkpoint.stopped = true;
    checkpoint.stopReason = reason;
    checkpoint.currentPage = page;
    log.push({ page, url, status: reason, httpStatus: response.status, at: new Date().toISOString() });
    if (!dryRun) { await atomicJson(checkpointPath, checkpoint); await atomicJson(logPath, log); }
    process.exitCode = 3; break;
  }

  const parsed = parseThreadPage(html, page, url, targetPostId || null, { model: approvedSource.targetModel, set: approvedSource.targetSet, requireIdentity: approvedSource.requireIdentity === true });
  if (approvedSource.targetModel && parsed.items.some(item => item.model !== approvedSource.targetModel || item.set !== approvedSource.targetSet)) {
    throw new Error("Parsed post model/set does not match the registered source identity.");
  }
  if (parsed.items.length === 0) {
    const pageHasForumPosts = parsed.diagnostics?.postCount > 0 && parsed.diagnostics?.bodyCount > 0;
    if (!pageHasForumPosts) {
      checkpoint.stopped = true;
      checkpoint.stopReason = "NO_POST_IMAGES_FOUND";
      checkpoint.currentPage = page;
      console.log(JSON.stringify({ parseDiagnostics: parsed.diagnostics, title: parsed.title, page, url }, null, 2));
      log.push({ page, url, status: "NO_POST_IMAGES_FOUND", title: parsed.title, diagnostics: parsed.diagnostics, at: new Date().toISOString() });
      if (!dryRun) { await atomicJson(checkpointPath, checkpoint); await atomicJson(logPath, log); }
      process.exitCode = 4; break;
    }
    checkpoint.completedPages = [...new Set([...checkpoint.completedPages, page])].sort((a,b) => a-b);
    checkpoint.emptyPhotoPages = [...new Set([...checkpoint.emptyPhotoPages, page])].sort((a,b) => a-b);
    checkpoint.currentPage = page;
    checkpoint.stopped = false;
    checkpoint.stopReason = null;
    checkpoint.lastUpdated = new Date().toISOString();
    log.push({ page, url, status: "PASS_NO_PHOTOS", title: parsed.title, diagnostics: parsed.diagnostics, at: new Date().toISOString() });
    if (!dryRun) { await atomicJson(checkpointPath, checkpoint); await atomicJson(logPath, log); }
    processed++;
    if (page < end) await sleep(delayMs);
    continue;
  }

  for (const item of parsed.items) {
    item.sourceId = sourceId;
    item.sourceThread = sourceThreadUrl;
    // Keep every source occurrence. Duplicate resolution is a later catalog-cleanup task.
    item.id = `${sourceId}-${item.id}`;
    catalog.items.push(item);
  }
  checkpoint.completedPages = [...new Set([...checkpoint.completedPages, page])].sort((a,b) => a-b);
  checkpoint.currentPage = page;
  checkpoint.stopped = false;
  checkpoint.stopReason = null;
  checkpoint.lastUpdated = new Date().toISOString();
  log.push({ page, url, status: "PASS", itemCount: parsed.items.length, title: parsed.title, at: new Date().toISOString() });
  if (!dryRun) {
    catalog.updatedAt = new Date().toISOString();
    await atomicJson(catalogPath, catalog);
    await publishCatalogChunks(catalog);
    await atomicJson(checkpointPath, checkpoint);
    await atomicJson(logPath, log);
  }
  processed++;
  if (page < end) await sleep(delayMs);
}

if (!dryRun) {
  // Rebuild public chunks from the canonical state even when every requested page was already checkpointed.
  await publishCatalogChunks(catalog);
  await atomicJson(checkpointPath, checkpoint);
  await atomicJson(logPath, log);
}
console.log(JSON.stringify({
  start, end, processed, completedPages: checkpoint.completedPages,
  itemCount: catalog.items.length,
  directImageCount: catalog.items.filter(item => item.originalKind === "direct-image").length,
  viewerLinkCount: catalog.items.filter(item => item.originalKind === "image-viewer").length,
  stopped: checkpoint.stopped, stopReason: checkpoint.stopReason || null, dryRun
}, null, 2));
