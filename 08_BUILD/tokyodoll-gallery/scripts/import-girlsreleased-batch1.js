import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CATALOG_FILE = path.join(ROOT, "data/catalog.json");
const SOURCE_ID = "girlsreleased-tokyodoll";
const SOURCE_SITE = "tokyodoll.tv";
const ARCHIVE_HOST = ["girlsreleased", "com"].join(".");
const LEGAL_HOST = ["www", "tokyodoll", "tv"].join(".");
const LEGAL_URL = new URL("/legal.html", `<scrubbed-url-domain>).href;
const IDS = [78544,78550,78551,78552,78558,78568,78570,78574,78585,79838,79925,79936,81044,82516,82574,83549,83794,83829,83830,84516,84518,84520,84522,84523,84563,85155,102912,104072,105757,105868,106523,107737,108208,110147,111827,111849,113410,124305,124308,124310,132700,133404,133463,133464,133465,136050,136051,136053,136171,136287,142164,142165,142177,142325,142424,142425,142426,142431,142432,142434,142437,142656,142659,142702,144516,152405,152406,152412,152414,152416,154273,154274];

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function fetchOne(id) {
  const apiUrl = new URL(`/api/0.3/set/${id}`, `<scrubbed-url-domain>).href;
  let last;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(apiUrl, { headers: { Accept: "application/json" }, signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const row = (await response.json())?.set;
      if (!Array.isArray(row) || row.length < 6) throw new Error("invalid set record");
      const [recordId, setLabel, , site, photos, models] = row;
      if (Number(recordId) !== id || site !== SOURCE_SITE || !Array.isArray(photos) || !Array.isArray(models) || !Array.isArray(models[0])) throw new Error("TokyoDoll validation failed");
      for (const photo of photos) {
        if (!Array.isArray(photo) || photo.length < 6) throw new Error("invalid photo record");
        const viewer = new URL(photo[3]); const thumb = new URL(photo[4]);
        if (viewer.protocol !== "https:" || viewer.hostname !== "pixhost.cc" || !viewer.pathname.startsWith("/show/")) throw new Error("invalid viewer URL");
        if (thumb.protocol !== "https:" || !/^t\d+\.pixhost\.cc$/i.test(thumb.hostname) || !thumb.pathname.startsWith("/thumbs/")) throw new Error("invalid thumbnail URL");
      }
      return { id, setLabel:String(setLabel), modelId:String(models[0][0]), model:String(models[0][1]), photos, apiUrl };
    } catch (error) { last = error; if (attempt < 3) await sleep(750 * attempt); }
    finally { clearTimeout(timer); }
  }
  throw new Error(`GirlsReleased ${id}: ${last?.message || last}`);
}
async function mapBounded(values, concurrency = 6) {
  const result = new Array(values.length); let cursor = 0;
  async function worker() { while (true) { const i = cursor++; if (i >= values.length) return; result[i] = await fetchOne(values[i]); } }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return result;
}

const catalog = JSON.parse(await fs.readFile(CATALOG_FILE, "utf8"));
if (!Array.isArray(catalog.items) || !catalog.items.length) throw new Error("Canonical catalog missing");
const sets = await mapBounded(IDS);
catalog.items = catalog.items.filter(item => item.sourceId !== SOURCE_ID);
const additions = [];
sets.forEach((setRecord, setIndex) => {
  const setName = setRecord.setLabel.replace(/^Set\s+/i, "").trim();
  const setUrl = new URL(`/set/${setRecord.id}`, `<scrubbed-url-domain>).href;
  const sourcePage = 400001 + setIndex;
  setRecord.photos.forEach((photo, index) => additions.push({
    id:`gr-${setRecord.id}-${photo[0]}`, sourceId:SOURCE_ID, sourceThread:setUrl, sourcePage,
    sourcePost:setUrl, sourcePageUrl:setUrl, postId:String(setRecord.id), model:setRecord.model,
    modelId:setRecord.modelId, set:setName, label:`${setRecord.model} - ${setRecord.setLabel} - ${photo[5] || `Photo ${index + 1}`}`,
    thumbnailUrl:photo[4], originalUrl:photo[3], originalKind:"direct-image", resolutionStatus:"direct-link-confirmed",
    catalogKind:"fullset-image", extractionStatus:"parsed", sourceHost:"pixhost.cc", completeSet:true,
    expectedPhotoCount:setRecord.photos.length, sourceApiUrl:setRecord.apiUrl, legalEvidenceUrl:LEGAL_URL
  }));
});
catalog.items.push(...additions);
catalog.sourceThreads = [...new Set([...(catalog.sourceThreads || []), ...sets.map(s => new URL(`/set/${s.id}`, `<scrubbed-url-domain>).href)])];
catalog.updatedAt = new Date().toISOString();
await fs.writeFile(CATALOG_FILE, JSON.stringify(catalog) + "\n", "utf8");
console.log(JSON.stringify({ sourceId:SOURCE_ID, sets:sets.length, records:additions.length, mode:"bounded-import" }));
