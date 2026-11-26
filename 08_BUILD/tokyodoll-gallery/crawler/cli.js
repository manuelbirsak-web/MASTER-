import fs from "node:fs/promises";
import path from "node:path";
import robotsParser from "robots-parser";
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
if (requestedUrl.protocol !== "https:" || requestedUrl.hostname.toLowerCase() !== approvedSource.host.toLowerCase()) {
  throw new Error("Requested URL must use HTTPS and match the approved source registry host.");
}
if (!args["public-output"] || !args.output) {
  throw new Error("Every source requires separate --output and --public-output staging directories; canonical output is never used.");
}
const expectedStage = path.resolve("staging", sourceId);
const privateOutput = path.resolve(args.output);
const publicOutput = path.resolve(args["public-output"]);
if (!privateOutput.startsWith(expectedStage + path.sep) || !publicOutput.startsWith(expectedStage + path.sep)) {
  throw new Error("Source output must remain inside staging/<source-id>/.");
}
if (publicOutput === path.resolve("public/data")) {
  throw new Error("Refusing to overwrite the production catalog.");
}

const USER_AGENT = "TokyoDollGalleryIndex/1.1 (metadata-only)";
const robotsUrl = new URL("/robots.txt", approvedSource.origin).href;
const robotsResponse = await fetch(robotsUrl, {
  headers: { "user-agent": USER_AGENT },
  redirect: "error",
  signal: AbortSignal.timeout(timeoutMs)
});
if (!robotsResponse.ok) throw new Error("Robots preflight failed closed: HTTP " + robotsResponse.status);
const robots = robotsParser(robotsUrl, await robotsResponse.text());
for (let page = start; page <= end; page++) {
  const target = threadPageUrl(page, baseUrl);
  if (robots.isAllowed(target, USER_AGENT) !== true) {
    throw new Error("Robots policy does not explicitly allow requested page: " + target);
  }
}

const baseDir = path.resolve(args.output);
const publicDataDir = path.resolve(args["public-output"]);
const publicPagesDir = path.join(publicDataDir, "pages");
await fs.mkdir(baseDir, { recursive: true });
await fs.mkdir(publicPagesDir, { recursive: true });

const catalogPath = path.join(baseDir, "catalog.json"); // local canonical state; public output is chunked
const manifestPath = path.join(publicDataDir, "catalog.json");
const checkpointPath = path.join(baseDir, "checkpoint.json");
const logPath = path.join(baseDir, "crawl-log.json");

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
  return { schemaVersion: 1, sourceThread: manifest.sourceThread, items: pageItems, updatedAt: manifest.generatedAt };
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
    sourceThread: catalog.sourceThread,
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
if (!catalog) catalog = { schemaVersion: 1, sourceThread: baseUrl, items: [] };
let checkpoint = await readJson(checkpointPath, { schemaVersion: 1, sourceThread: baseUrl, completedPages: [], stopped: false });
let log = await readJson(logPath, []);
if (catalog.sourceThread !== baseUrl || checkpoint.sourceThread !== baseUrl) {
  if (!force) throw new Error("Existing catalog/checkpoint belongs to another thread. Use --force only to reset this output directory.");
  catalog = { schemaVersion: 1, sourceThread: baseUrl, items: [] };
  checkpoint = { schemaVersion: 1, sourceThread: baseUrl, completedPages: [], stopped: false };
  log = [];
}
if (force) {
  catalog = { schemaVersion: 1, sourceThread: baseUrl, items: [] };
  checkpoint = { schemaVersion: 1, sourceThread: baseUrl, completedPages: [], stopped: false };
  log = [];
}
const byOriginal = new Map(catalog.items.map(item => [item.originalUrl, item]));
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

  const challenge = detectChallenge(html, response.status);
  if (challenge || !response.ok) {
    const reason = challenge || `HTTP_${response.status}`;
    checkpoint.stopped = true;
    checkpoint.stopReason = reason;
    checkpoint.currentPage = page;
    log.push({ page, url, status: reason, httpStatus: response.status, at: new Date().toISOString() });
    if (!dryRun) { await atomicJson(checkpointPath, checkpoint); await atomicJson(logPath, log); }
    process.exitCode = 3; break;
  }

  const parsed = parseThreadPage(html, page, url);
  if (parsed.items.length === 0) {
    checkpoint.stopped = true;
    checkpoint.stopReason = "NO_POST_IMAGES_FOUND";
    checkpoint.currentPage = page;
    log.push({ page, url, status: "NO_POST_IMAGES_FOUND", title: parsed.title, at: new Date().toISOString() });
    if (!dryRun) { await atomicJson(checkpointPath, checkpoint); await atomicJson(logPath, log); }
    process.exitCode = 4; break;
  }

  for (const item of parsed.items) {
    item.sourceId = sourceId;
    const existing = byOriginal.get(item.originalUrl);
    if (!existing) { byOriginal.set(item.originalUrl, item); catalog.items.push(item); }
    else {
      existing.duplicateSourcePages = [...new Set([...(existing.duplicateSourcePages || [existing.sourcePage]), page])].sort((a,b) => a-b);
      if ((!existing.model || !existing.set) && item.model && item.set) {
        Object.assign(existing, { model: item.model, set: item.set, label: item.label, extractionStatus: "parsed" });
      } else if (item.model && item.set && (existing.model !== item.model || existing.set !== item.set)) {
        existing.metadataConflict = true;
        existing.metadataConflicts = existing.metadataConflicts || [];
        const conflict = { sourcePage: page, sourcePost: item.sourcePost, model: item.model, set: item.set };
        if (!existing.metadataConflicts.some(x => x.sourcePage === conflict.sourcePage && x.model === conflict.model && x.set === conflict.set)) {
          existing.metadataConflicts.push(conflict);
        }
      }
    }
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
