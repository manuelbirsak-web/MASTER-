import fs from "node:fs/promises";
import path from "node:path";
import { parseThreadPage, detectChallenge, threadPageUrl, THREAD_BASE } from "./parser.js";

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
const baseDir = path.resolve(args.output || "data");
await fs.mkdir(baseDir, { recursive: true });
const catalogPath = path.join(baseDir, "catalog.json");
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
function pageUrl(page) {
  return threadPageUrl(page, baseUrl);
}
async function fetchPage(url) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": "TokyoDollGalleryIndex/1.1 (metadata-only)" },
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

let catalog = await readJson(catalogPath, { schemaVersion: 1, sourceThread: baseUrl, items: [] });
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
  checkpoint.lastUpdated = new Date().toISOString();
  log.push({ page, url, status: "PASS", itemCount: parsed.items.length, title: parsed.title, at: new Date().toISOString() });
  if (!dryRun) {
    catalog.updatedAt = new Date().toISOString();
    await atomicJson(catalogPath, catalog);
    await atomicJson(checkpointPath, checkpoint);
    await atomicJson(logPath, log);
  }
  processed++;
  if (page < end) await sleep(delayMs);
}
console.log(JSON.stringify({ start, end, processed, completedPages: checkpoint.completedPages,
  itemCount: catalog.items.length, stopped: checkpoint.stopped,
  stopReason: checkpoint.stopReason || null, dryRun }, null, 2));
