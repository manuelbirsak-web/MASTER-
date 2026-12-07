import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  IMAGE_LINK_STATUS as STATUS,
  collectImageUrlTargets,
  fingerprintTargets,
  statusName
} from "./image-link-validation-core.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public", "data");
const DATA = path.join(ROOT, "data");
const REPORT_FILE = path.join(DATA, "image-link-validation.json");
const DETAILS_FILE = path.join(DATA, "image-link-validation-details.json");
const CHALLENGE_PATTERN = /cf-chl|challenge-platform|captcha|verify you are human|just a moment|access denied|sign in to view|please log in|premium members only|subscription required/i;

function argValue(name, fallback) {
  const index = process.argv.indexOf("--" + name);
  return index >= 0 && process.argv[index + 1] ? Number(process.argv[index + 1]) : fallback;
}

function hasFlag(name) {
  return process.argv.includes("--" + name);
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function contentType(response) {
  return String(response.headers?.get?.("content-type") || "").split(";")[0].trim().toLowerCase();
}

function readHttpStatus(status) {
  if (status === 404 || status === 410) return STATUS.BROKEN;
  if ([401, 403, 429, 451].includes(status)) return STATUS.BLOCKED;
  if (status === 405 || status === 501) return STATUS.UNSUPPORTED_METHOD;
  if (status >= 500 || status === 0) return STATUS.NETWORK_ERROR;
  return STATUS.UNVERIFIED;
}

async function readLimitedText(body, limit = 4096) {
  if (!body?.getReader) return "";
  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (total < limit) {
      const part = await reader.read();
      if (part.done) break;
      const value = part.value instanceof Uint8Array ? part.value : new Uint8Array(part.value);
      const slice = value.subarray(0, Math.max(0, limit - total));
      chunks.push(slice);
      total += slice.length;
      if (slice.length === 0 || total >= limit) break;
    }
  } finally {
    try { await reader.cancel(); } catch {}
  }
  return Buffer.concat(chunks.map(chunk => Buffer.from(chunk))).toString("utf8");
}

async function inspectHtmlResponse(response) {
  const type = contentType(response);
  if (!type.includes("text/html") && !type.includes("application/xhtml+xml")) {
    try { await response.body?.cancel?.(); } catch {}
    return { response, bodyText: "", type };
  }
  const bodyText = await readLimitedText(response.body, 4096);
  return { response, bodyText, type };
}

export async function validateOneTarget(target, {
  fetchImpl = fetch,
  timeoutMs = 12000,
  referer = "https://tokyodoll-gallery.pages.dev/"
} = {}) {
  const headers = {
    "User-Agent": "TokyoDoll-Gallery-Link-Audit/1.0",
    "Referer": referer,
    "Accept": "image/avif,image/webp,image/apng,image/*,text/html;q=0.8,*/*;q=0.5"
  };
  const expectsImage = target.roles.includes("thumbnail") || target.roles.includes("original-direct");
  let response;
  let method = "HEAD";
  let bodyText = "";
  try {
    response = await fetchImpl(target.url, {
      method,
      headers,
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    return { status: STATUS.NETWORK_ERROR, method, error: String(error?.message || error) };
  }

  let type = contentType(response);
  if (response.status === 405 || response.status === 501) {
    method = "GET_RANGE";
    try {
      response = await fetchImpl(target.url, {
        method: "GET",
        headers: { ...headers, "Range": expectsImage ? "bytes=0-0" : "bytes=0-4095" },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs)
      });
      type = contentType(response);
      if (!expectsImage) {
        const inspected = await inspectHtmlResponse(response);
        response = inspected.response;
        type = inspected.type;
        bodyText = inspected.bodyText;
      } else {
        try { await response.body?.cancel?.(); } catch {}
      }
    } catch (error) {
      return { status: STATUS.NETWORK_ERROR, method, error: String(error?.message || error) };
    }
  } else if (!expectsImage && response.ok && (type.includes("text/html") || type.includes("application/xhtml+xml"))) {
    method = "HEAD+HTML_RANGE";
    try {
      const ranged = await fetchImpl(target.url, {
        method: "GET",
        headers: { ...headers, "Range": "bytes=0-4095", "Accept": "text/html,application/xhtml+xml" },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs)
      });
      const inspected = await inspectHtmlResponse(ranged);
      response = inspected.response;
      type = inspected.type;
      bodyText = inspected.bodyText;
    } catch (error) {
      return { status: STATUS.NETWORK_ERROR, method, error: String(error?.message || error) };
    }
  }

  const httpStatus = Number(response.status || 0);
  const finalUrl = String(response.url || target.url);
  const common = { method, httpStatus, contentType: type, finalUrl };
  if ([401, 403, 429, 451].includes(httpStatus)) {
    return { ...common, status: STATUS.BLOCKED, error: "Access denied, rate-limited or restricted; no retry or bypass attempted." };
  }
  if (httpStatus === 404 || httpStatus === 410) {
    return { ...common, status: STATUS.BROKEN, error: "Source returned HTTP " + httpStatus + "." };
  }
  if (httpStatus === 405 || httpStatus === 501) {
    return { ...common, status: STATUS.UNSUPPORTED_METHOD, error: "Host does not support the permitted status probe." };
  }
  if (httpStatus >= 500 || httpStatus === 0) {
    return { ...common, status: STATUS.NETWORK_ERROR, error: "Source returned HTTP " + httpStatus + "." };
  }
  if (httpStatus < 200 || httpStatus >= 300) {
    return { ...common, status: STATUS.UNVERIFIED, error: "Unexpected HTTP status " + httpStatus + "." };
  }
  if (!finalUrl.startsWith("https://")) {
    return { ...common, status: STATUS.BLOCKED, error: "Final URL is not HTTPS; refusing mixed-content publication." };
  }
  if (bodyText && CHALLENGE_PATTERN.test(bodyText)) {
    return { ...common, status: STATUS.BLOCKED, error: "Public page returned a challenge or sign-in gate; no bypass attempted." };
  }
  if (expectsImage) {
    return type.startsWith("image/")
      ? { ...common, status: STATUS.AVAILABLE }
      : { ...common, status: STATUS.WRONG_CONTENT_TYPE, error: "Expected image content but received " + (type || "no content type") + "." };
  }
  if (type.startsWith("image/") || type.includes("text/html") || type.includes("application/xhtml+xml")) {
    return { ...common, status: STATUS.AVAILABLE };
  }
  return { ...common, status: STATUS.WRONG_CONTENT_TYPE, error: "Viewer link returned an unexpected content type: " + (type || "none") + "." };
}

async function loadCatalogItems() {
  const manifest = JSON.parse(await fs.readFile(path.join(PUBLIC, "catalog.json"), "utf8"));
  if (!Array.isArray(manifest.pageFiles) || manifest.pageFiles.length === 0) {
    throw new Error("Generated catalog manifest has no pageFiles; refusing partial image audit.");
  }
  const items = [];
  for (const rel of manifest.pageFiles) {
    const file = path.resolve(PUBLIC, rel);
    if (!file.startsWith(PUBLIC + path.sep)) throw new Error("Catalog page path escapes public data directory.");
    const chunk = JSON.parse(await fs.readFile(file, "utf8"));
    if (!Array.isArray(chunk.items) || chunk.items.length === 0) {
      throw new Error("Catalog page is empty or invalid: " + rel);
    }
    items.push(...chunk.items);
  }
  if (items.length !== manifest.itemCount) throw new Error("Catalog page count does not match manifest itemCount.");
  return items;
}

async function main() {
  const concurrency = Math.max(1, Math.min(32, argValue("concurrency", 12)));
  const perHost = Math.max(1, Math.min(concurrency, argValue("per-host", 4)));
  const timeoutMs = Math.max(1000, Math.min(60000, argValue("timeout-ms", 12000)));
  const checkpointEvery = Math.max(10, Math.min(5000, argValue("checkpoint-every", 200)));
  const maxUrls = argValue("max-urls", 0);
  const force = hasFlag("force");
  const resume = hasFlag("resume") || !force;

  await fs.mkdir(DATA, { recursive: true });
  const items = await loadCatalogItems();
  const allTargets = collectImageUrlTargets(items);
  const targets = maxUrls > 0 ? allTargets.slice(0, maxUrls) : allTargets;
  if (targets.length === 0) throw new Error("No public image URLs found; refusing empty validation.");
  const fingerprint = fingerprintTargets(targets);
  const statusBytes = new Uint8Array(targets.length);
  const detailsByIndex = new Map();
  const redirectsByIndex = new Map();
  const blockedHosts = new Map();

  if (resume && !force) {
    try {
      const previous = JSON.parse(await fs.readFile(REPORT_FILE, "utf8"));
      const previousBitmap = Buffer.from(String(previous.statusBitmap || ""), "base64");
      const ageMs = Date.now() - Date.parse(previous.checkedAt || "");
      if (previous.catalogFingerprint === fingerprint &&
          previous.uniqueUrlCount === targets.length &&
          previousBitmap.length === targets.length &&
          Number.isFinite(ageMs) && ageMs >= 0 && ageMs < 24 * 60 * 60 * 1000) {
        previousBitmap.copy(statusBytes);
        for (const entry of previous.blockedHosts || []) blockedHosts.set(entry.host, entry);
      }
      const previousDetails = JSON.parse(await fs.readFile(DETAILS_FILE, "utf8"));
      if (previous.catalogFingerprint === fingerprint) {
        for (const item of previousDetails.failures || []) detailsByIndex.set(item.index, item);
        for (const item of previousDetails.redirects || []) redirectsByIndex.set(item.index, item);
      }
    } catch {}
  }

  const queues = new Map();
  for (let index = 0; index < targets.length; index++) {
    if (statusBytes[index] !== STATUS.UNVERIFIED) continue;
    const target = targets[index];
    const queue = queues.get(target.host) || [];
    queue.push({ index, target });
    queues.set(target.host, queue);
  }
  const hosts = [...queues.keys()].sort((a, b) => queues.get(b).length - queues.get(a).length);
  const activeByHost = new Map();
  let cursor = 0;
  let remaining = [...queues.values()].reduce((sum, queue) => sum + queue.length, 0);
  let completed = targets.length - remaining;

  async function writeCheckpoint(final = false) {
    const statusCounts = {};
    for (const code of statusBytes) {
      const name = statusName(code);
      statusCounts[name] = (statusCounts[name] || 0) + 1;
    }
    const checkedUrlCount = targets.length - (statusCounts.unverified || 0);
    const report = {
      schemaVersion: 1,
      kind: "image-link-validation",
      catalogFingerprint: fingerprint,
      uniqueUrlCount: targets.length,
      checkedUrlCount,
      coverageComplete: checkedUrlCount === targets.length && targets.length === allTargets.length,
      checkedAt: new Date().toISOString(),
      statusBitmap: Buffer.from(statusBytes).toString("base64"),
      statusCounts,
      failureCount: targets.length - (statusCounts.available || 0),
      blockedHosts: [...blockedHosts.entries()].map(([host, value]) => ({
        host,
        httpStatus: value.httpStatus || null,
        reason: value.error || value.reason || "Host blocked"
      })),
      final
    };
    const details = {
      schemaVersion: 1,
      kind: "image-link-validation-details",
      catalogFingerprint: fingerprint,
      failures: [...detailsByIndex.values()].sort((a, b) => a.index - b.index),
      redirects: [...redirectsByIndex.values()].sort((a, b) => a.index - b.index)
    };
    await fs.writeFile(REPORT_FILE, JSON.stringify(report, null, 2) + "\n", "utf8");
    await fs.writeFile(DETAILS_FILE, JSON.stringify(details, null, 2) + "\n", "utf8");
  }

  async function nextJob() {
    while (remaining > 0) {
      for (let i = 0; i < hosts.length; i++) {
        const host = hosts[cursor++ % hosts.length];
        const queue = queues.get(host);
        if (!queue || queue.length === 0) continue;
        if (blockedHosts.has(host)) {
          while (queue.length) {
            const skipped = queue.shift();
            statusBytes[skipped.index] = STATUS.BLOCKED;
            detailsByIndex.set(skipped.index, {
              index: skipped.index,
              url: skipped.target.url,
              status: "blocked",
              error: "Host blocked after an access-control or rate-limit response; no further requests sent.",
              affectedSets: skipped.target.affectedSets
            });
            remaining--;
            completed++;
          }
          continue;
        }
        if ((activeByHost.get(host) || 0) < perHost) {
          const job = queue.shift();
          activeByHost.set(host, (activeByHost.get(host) || 0) + 1);
          return job;
        }
      }
      if (remaining === 0) return null;
      await delay(40);
    }
    return null;
  }

  async function worker() {
    while (true) {
      const job = await nextJob();
      if (!job) return;
      const result = await validateOneTarget(job.target, { timeoutMs });
      statusBytes[job.index] = result.status;
      if (result.status !== STATUS.AVAILABLE) {
        detailsByIndex.set(job.index, {
          index: job.index,
          url: job.target.url,
          status: statusName(result.status),
          httpStatus: result.httpStatus || null,
          contentType: result.contentType || null,
          finalUrl: result.finalUrl || null,
          error: result.error || null,
          roles: job.target.roles,
          affectedSets: job.target.affectedSets,
          exampleItemIds: job.target.exampleItemIds
        });
      }
      if (result.finalUrl && result.finalUrl !== job.target.url) {
        redirectsByIndex.set(job.index, { index: job.index, url: job.target.url, finalUrl: result.finalUrl, status: statusName(result.status) });
      }
      if (result.status === STATUS.BLOCKED) blockedHosts.set(job.target.host, result);
      activeByHost.set(job.target.host, Math.max(0, (activeByHost.get(job.target.host) || 1) - 1));
      remaining--;
      completed++;
      if (completed % checkpointEvery === 0) {
        await writeCheckpoint(false);
        process.stdout.write("Image URL audit progress: " + completed + "/" + targets.length + "\n");
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  await writeCheckpoint(true);
  const statusCounts = {};
  for (const code of statusBytes) {
    const name = statusName(code);
    statusCounts[name] = (statusCounts[name] || 0) + 1;
  }
  process.stdout.write(JSON.stringify({
    totalItems: items.length,
    uniqueUrls: targets.length,
    fullCatalogUniqueUrls: allTargets.length,
    checkedUrls: targets.length - (statusCounts.unverified || 0),
    coverageComplete: targets.length === allTargets.length && !(statusCounts.unverified || 0),
    statusCounts,
    blockedHosts: [...blockedHosts.keys()],
    report: REPORT_FILE,
    details: DETAILS_FILE
  }, null, 2) + "\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error?.stack || error) + "\n");
    process.exitCode = 1;
  });
}
