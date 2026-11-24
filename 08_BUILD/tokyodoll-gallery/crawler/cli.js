import fs from "node:fs/promises";
import path from "node:path";
import { parseThreadPage, detectChallenge, THREAD_BASE } from "./parser.js";

const args = Object.fromEntries(process.argv.slice(2).map((arg, i, all) => {
  if (!arg.startsWith("--")) return [];
  const key = arg.slice(2);
  const value = all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : "true";
  return [key, value];
}).filter(Boolean));

const start = Number(args.start || 1);
const end = Number(args.end || 39);
const dryRun = args["dry-run"] === "true";
const baseDir = path.resolve("data");
await fs.mkdir(baseDir, { recursive: true });
const catalogPath = path.join(baseDir, "catalog.json");
const checkpointPath = path.join(baseDir, "checkpoint.json");
const logPath = path.join(baseDir, "crawl-log.json");

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, "utf8")); } catch { return fallback; }
}
async function atomicJson(file, value) {
  const temp = `${file}.tmp`;
  await fs.writeFile(temp, JSON.stringify(value, null, 2) + "\n", "utf8");
  await fs.rename(temp, file);
}
function pageUrl(page) {
  return page === 1 ? THREAD_BASE : new URL(`page${page}`, THREAD_BASE).href;
}

let catalog = await readJson(catalogPath, { schemaVersion: 1, sourceThread: THREAD_BASE, items: [] });
let checkpoint = await readJson(checkpointPath, { schemaVersion: 1, completedPages: [], stopped: false });
let log = await readJson(logPath, []);
const byOriginal = new Map(catalog.items.map(item => [item.originalUrl, item]));

for (let page = start; page <= end; page++) {
  if (checkpoint.completedPages.includes(page)) continue;
  const url = pageUrl(page);
  let html, statusCode;
  try {
    const response = await fetch(url, {
      headers: { "user-agent": "TokyoDollGalleryIndex/1.0 (metadata-only; contact: repository owner)" },
      redirect: "follow",
      signal: AbortSignal.timeout(25000)
    });
    statusCode = response.status;
    html = await response.text();
  } catch (error) {
    checkpoint.stopped = true;
    checkpoint.stopReason = `FETCH_ERROR: ${error.message}`;
    checkpoint.currentPage = page;
    await atomicJson(checkpointPath, checkpoint);
    log.push({ page, url, status: "FETCH_ERROR", message: error.message, at: new Date().toISOString() });
    await atomicJson(logPath, log);
    process.exitCode = 2;
    break;
  }

  const challenge = detectChallenge(html, statusCode);
  if (challenge) {
    checkpoint.stopped = true;
    checkpoint.stopReason = challenge;
    checkpoint.currentPage = page;
    await atomicJson(checkpointPath, checkpoint);
    log.push({ page, url, status: challenge, httpStatus: statusCode, at: new Date().toISOString() });
    await atomicJson(logPath, log);
    process.exitCode = 3;
    break;
  }
  if (statusCode < 200 || statusCode >= 300) {
    checkpoint.stopped = true;
    checkpoint.stopReason = `HTTP_${statusCode}`;
    checkpoint.currentPage = page;
    await atomicJson(checkpointPath, checkpoint);
    await atomicJson(logPath, log);
    process.exitCode = 4;
    break;
  }

  const parsed = parseThreadPage(html, page, url);
  for (const item of parsed.items) {
    const existing = byOriginal.get(item.originalUrl);
    if (!existing) {
      byOriginal.set(item.originalUrl, item);
      catalog.items.push(item);
    } else {
      const pages = new Set([...(existing.duplicateSourcePages || [existing.sourcePage]), page]);
      existing.duplicateSourcePages = [...pages].sort((a,b) => a-b);
      if ((!existing.model || !existing.set) && item.model && item.set) {
        existing.model = item.model;
        existing.set = item.set;
        existing.label = item.label;
      }
    }
  }
  checkpoint.completedPages = [...new Set([...checkpoint.completedPages, page])].sort((a,b) => a-b);
  checkpoint.currentPage = page;
  checkpoint.stopped = false;
  checkpoint.lastUpdated = new Date().toISOString();
  log.push({ page, url, status: "PASS", itemCount: parsed.items.length, title: parsed.title, dryRun, at: new Date().toISOString() });

  if (!dryRun) {
    catalog.updatedAt = new Date().toISOString();
    await atomicJson(catalogPath, catalog);
  }
  await atomicJson(checkpointPath, checkpoint);
  await atomicJson(logPath, log);
  // Respectful low-rate crawling. No concurrency; one request per page.
  await new Promise(resolve => setTimeout(resolve, 1200));
}
console.log(JSON.stringify({ start, end, completedPages: checkpoint.completedPages, itemCount: catalog.items.length, stopped: checkpoint.stopped, stopReason: checkpoint.stopReason || null, dryRun }, null, 2));
