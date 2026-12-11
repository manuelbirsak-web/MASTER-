import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_FILE = path.join(ROOT, "data/catalog.json");
const SOURCE_ID = "girlsreleased-tokyodoll";
const SOURCE_SITE = "tokyodoll.tv";
const GR_HOST = ["girlsreleased", "com"].join(".");
const TD_HOST = ["www", "tokyodoll", "tv"].join(".");
const LEGAL_EVIDENCE_URL = `<scrubbed-url-domain>;
const IDS = [78544,78550,78551,78552,78558,78568,78570,78574,78585,79838,79925,79936,81044,82516,82574,83549,83794,83829,83830,84516,84518,84520,84522,84523,84563,85155,102912,104072,105757,105868,106523,107737,108208,110147,111827,111849,113410,124305,124308,124310,132700,133404,133463,133464,133465,136050,136051,136053,136171,136287,142164,142165,142177,142325,142424,142425,142426,142431,142432,142434,142437,142656,142659,142702,144516,152405,152406,152412,152414,152416,154273,154274];

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function validatePhoto(record) {
  if (!Array.isArray(record) || record.length < 6) throw new Error("Invalid GirlsReleased photo record");
  const viewer = new URL(record[3]);
  const thumb = new URL(record[4]);
  if (viewer.protocol !== "https:" || viewer.hostname !== "pixhost.cc" || !viewer.pathname.startsWith("/show/")) throw new Error("Unexpected GirlsReleased viewer URL");
  if (thumb.protocol !== "https:" || !/^t\d+\.pixhost\.cc$/i.test(thumb.hostname) || !thumb.pathname.startsWith("/thumbs/")) throw new Error("Unexpected GirlsReleased thumbnail URL");
}

async function requestJson(url, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(url, { headers: { Accept: "application/json,text/plain,*/*" }, signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(attempt * 1500);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

async function fetchSet(id) {
  const apiUrl = `<scrubbed-url-domain>;
  const payload = await requestJson(apiUrl);
  const record = payload?.set;
  if (!Array.isArray(record) || record.length < 6) throw new Error(`GirlsReleased ${id} has an invalid set record`);
  const [recordId, setName, , site, photos, models] = record;
  if (Number(recordId) !== id || site !== SOURCE_SITE || !Array.isArray(photos) || !Array.isArray(models) || !Array.isArray(models[0])) throw new Error(`GirlsReleased ${id} failed TokyoDoll validation`);
  photos.forEach(validatePhoto);
  return { id, setName: String(setName), modelId: String(models[0][0]), model: String(models[0][1]), photos, apiUrl };
}

const catalog = JSON.parse(await fs.readFile(SOURCE_FILE, "utf8"));
if (!Array.isArray(catalog.items) || catalog.items.length === 0) throw new Error("Canonical catalog is missing or empty");
catalog.items = catalog.items.filter(item => item.sourceId !== SOURCE_ID);

const sets = [];
for (const id of IDS) {
  sets.push(await fetchSet(id));
  await sleep(250);
}

const imported = [];
sets.forEach((setRecord, setIndex) => {
  const normalizedSet = setRecord.setName.replace(/^Set\s+/i, "").trim();
  const setUrl = `<scrubbed-url-domain>;
  const sourcePage = 400001 + setIndex;
  setRecord.photos.forEach((photo, photoIndex) => imported.push({
    id: `gr-${setRecord.id}-${photo[0]}`,
    sourceId: SOURCE_ID,
    sourceThread: setUrl,
    sourcePage,
    sourcePost: setUrl,
    sourcePageUrl: setUrl,
    postId: String(setRecord.id),
    model: setRecord.model,
    modelId: setRecord.modelId,
    set: normalizedSet,
    label: `${setRecord.model} - ${setRecord.setName} - ${photo[5] || `Photo ${photoIndex + 1}`}`,
    thumbnailUrl: photo[4],
    originalUrl: photo[3],
    originalKind: "image-viewer",
    resolutionStatus: "viewer-link-confirmed",
    catalogKind: "fullset-image",
    extractionStatus: "parsed",
    sourceHost: "pixhost.cc",
    completeSet: true,
    expectedPhotoCount: setRecord.photos.length,
    sourceApiUrl: setRecord.apiUrl,
    legalEvidenceUrl: LEGAL_EVIDENCE_URL
  }));
});

catalog.items.push(...imported);
catalog.sourceThreads = [...new Set([...(catalog.sourceThreads || []), ...sets.map(set => `<scrubbed-url-domain>)])];
catalog.updatedAt = new Date().toISOString();
await fs.writeFile(SOURCE_FILE, JSON.stringify(catalog) + "\n", "utf8");
console.log(JSON.stringify({ sourceId: SOURCE_ID, sets: sets.length, records: imported.length, legalEvidenceUrl: LEGAL_EVIDENCE_URL }, null, 2));
