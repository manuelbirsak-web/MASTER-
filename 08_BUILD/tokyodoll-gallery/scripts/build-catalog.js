import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanModelName, expectedPhotoCount, isPhotoItem, setIdentityKey } from "../src/set-identity.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function isValidOfficialSampleThumbnail(value) {
  if (value === null) return true;
  try {
    const url = new URL(value);
    const filename = url.pathname.slice("/sample/".length);
    return url.protocol === "https:" &&
      url.hostname === "www.tokyodoll.tv" &&
      url.pathname.startsWith("/sample/") &&
      /^[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(filename) &&
      !url.search && !url.hash;
  } catch {
    return false;
  }
}

async function atomicJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(value) + "\n", "utf8");
  await fs.rename(temp, file);
}

export async function buildCatalog({
  sourceFile = path.join(ROOT, "data/catalog.json"),
  publicDataDir = path.join(ROOT, "public/data"),
  officialUpdatesFile = path.join(ROOT, "data/official-updates.json"),
  viperGirlsFile = path.join(ROOT, "data/vipergirls-sets.json"),
  fullViperGirlsFile = path.join(ROOT, "data/vipergirls-fullsets.json"),
  publicFullsetsFile = path.join(ROOT, "data/public-fullsets.json")
} = {}) {
  const raw = JSON.parse(await fs.readFile(sourceFile, "utf8"));
  if (!raw || !Array.isArray(raw.items) || raw.items.length === 0) {
    throw new Error("Canonical catalog is missing or has no items; refusing to publish an empty gallery.");
  }

  let officialItems = [];
  if (officialUpdatesFile) {
    try {
      const official = JSON.parse(await fs.readFile(officialUpdatesFile, "utf8"));
      if (!Array.isArray(official.items)) throw new Error("Official updates file must contain an items array.");
      officialItems = official.items;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  const existingIds = new Set(raw.items.map(item => item.id));
  const additions = officialItems.filter(item => {
    if (!item.id || existingIds.has(item.id)) return false;
    if (item.catalogKind !== "official-source-link" || item.originalKind !== "official-sample-page" || item.sourceId !== "tokyodoll-official-updates" || !isValidOfficialSampleThumbnail(item.thumbnailUrl) || !/^https:\/\/www\.tokyodoll\.tv\/sample_\d+\.html$/.test(item.originalUrl || "")) {
      throw new Error("Official update entry failed metadata-only source validation.");
    }
    existingIds.add(item.id);
    return true;
  });

  let viperGirlsItems = [];
  if (viperGirlsFile) {
    try {
      const viper = JSON.parse(await fs.readFile(viperGirlsFile, "utf8"));
      if (viper.metadataOnly !== true || viper.sourceId !== "vipergirls-additional" || !Array.isArray(viper.items)) {
        throw new Error("ViperGirls import must be a metadata-only item list for the registered source.");
      }
      viperGirlsItems = viper.items.filter(item => {
        if (!item.id || existingIds.has(item.id)) return false;
        const post = new URL(item.sourcePost);
        if (post.protocol !== "https:" || post.hostname !== "vipergirls.to" ||
            item.sourceId !== "vipergirls-additional" || item.catalogKind !== "source-post-link" ||
            item.originalKind !== "source-post" || item.thumbnailUrl !== null ||
            item.originalUrl !== item.sourcePost || !item.model || !item.set ||
            !item.id.startsWith("vg-2186897-") && !item.id.startsWith("vg-1467435-")) {
          throw new Error("ViperGirls set reference failed metadata-only provenance validation.");
        }
        existingIds.add(item.id);
        return true;
      });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  let fullViperGirlsItems = [];
  if (fullViperGirlsFile) {
    try {
      const full = JSON.parse(await fs.readFile(fullViperGirlsFile, "utf8"));
      if (full.schemaVersion !== 1 || full.kind !== "vipergirls-fullsets" || !Array.isArray(full.items)) {
        throw new Error("ViperGirls full-set import has an invalid schema.");
      }
      fullViperGirlsItems = full.items.filter(item => {
        if (!item.id || existingIds.has(item.id)) return false;
        let thread, post, thumbnail, original;
        try {
          thread = new URL(item.sourceThread);
          post = new URL(item.sourcePost);
          thumbnail = new URL(item.thumbnailUrl);
          original = new URL(item.originalUrl);
        } catch { throw new Error("ViperGirls full-set record contains an invalid URL."); }
        const pixhostThumbnail = /^t\d+\.pixhost\.cc$/i.test(thumbnail.hostname) && /^\/thumbs\//i.test(thumbnail.pathname);
        const imxThumbnail = thumbnail.hostname === "image.imx.to" && /^\/u\/[ti]\//i.test(thumbnail.pathname);
        const pixhostOriginal = (original.hostname === "pixhost.cc" && /^\/show\/.+\.(?:jpe?g|png|webp)$/i.test(original.pathname)) ||
          (/^img\d+\.pixhost\.cc$/i.test(original.hostname) && /^\/images\/.+\.(?:jpe?g|png|webp)$/i.test(original.pathname));
        const imxViewer = original.hostname === "imx.to" && /^\/i\/[a-z0-9]+$/i.test(original.pathname);
        const imageKindValid = (pixhostOriginal && item.originalKind === "direct-image" && item.resolutionStatus === "direct-link-confirmed") ||
          (imxViewer && item.originalKind === "image-viewer" && item.resolutionStatus === "viewer-link-unresolved");
        if (thread.protocol !== "https:" || thread.hostname !== "vipergirls.to" ||
            post.protocol !== "https:" || post.hostname !== "vipergirls.to" ||
            thumbnail.protocol !== "https:" || !(pixhostThumbnail || imxThumbnail) ||
            original.protocol !== "https:" || !imageKindValid ||
            !/^vipergirls-[a-z0-9-]+$/.test(item.sourceId || "") ||
            !isPhotoItem(item) || !item.model || !item.set || !item.postId ||
            item.sourceHost !== original.hostname ||
            !Number.isInteger(Number(item.sourcePage)) || !item.sourcePageUrl) {
          throw new Error("ViperGirls full-set record failed source, host, image or provenance validation.");
        }
        existingIds.add(item.id);
        return true;
      });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }


  let publicFullsetItems = [];
  if (publicFullsetsFile) {
    try {
      const publicImport = JSON.parse(await fs.readFile(publicFullsetsFile, "utf8"));
      if (publicImport.schemaVersion !== 1 || publicImport.kind !== "public-fullsets" || !Array.isArray(publicImport.items)) {
        throw new Error("Public full-set import has an invalid schema.");
      }
      const sourceGroups = new Map();
      publicFullsetItems = publicImport.items.filter(item => {
        if (!item.id || existingIds.has(item.id)) return false;
        let thread, post, thumbnail, original;
        try {
          thread = new URL(item.sourceThread);
          post = new URL(item.sourcePost);
          thumbnail = new URL(item.thumbnailUrl);
          original = new URL(item.originalUrl);
        } catch { throw new Error("Public full-set record contains an invalid URL."); }
        const pixhostThumbnail = /^t\d+\.pixhost\.cc$/i.test(thumbnail.hostname) && /^\/thumbs\//i.test(thumbnail.pathname);
        const imagetwistThumbnail = /^img\d+\.imagetwist\.com$/i.test(thumbnail.hostname) && /^\/th\//i.test(thumbnail.pathname);
        const pixhostOriginal = original.hostname === "pixhost.cc" && /^\/show\/\d+\/[^/]+\.(?:jpe?g|png|webp)$/i.test(original.pathname);
        const imagetwistOriginal = original.hostname === "imagetwist.com" && /^\/[a-z0-9]+\/[^/]+\.(?:jpe?g|png|webp)$/i.test(original.pathname);
        const imageKindValid = (pixhostOriginal && item.originalKind === "direct-image" && item.resolutionStatus === "direct-link-confirmed") ||
          (imagetwistOriginal && item.originalKind === "image-viewer" && item.resolutionStatus === "viewer-link-unresolved");
        const validPost = post.hostname === "kitty-kats.net" && post.pathname === thread.pathname && post.hash === "#post-" + String(item.postId);
        if (thread.protocol !== "https:" || thread.hostname !== "kitty-kats.net" || !/^\/threads\//i.test(thread.pathname) ||
            post.protocol !== "https:" || !validPost ||
            thumbnail.protocol !== "https:" || !(pixhostThumbnail || imagetwistThumbnail) ||
            original.protocol !== "https:" || !imageKindValid ||
            !/^public-kitty-kats-[a-z0-9-]+$/.test(item.sourceId || "") ||
            !isPhotoItem(item) || !item.model || !item.set || !/^\d+$/.test(String(item.postId || "")) ||
            item.sourceHost !== original.hostname || item.sourcePageUrl !== item.sourceThread ||
            item.sourcePage !== 1 || item.catalogKind !== "fullset-image" ||
            item.extractionStatus !== "parsed" || item.completeSet !== true ||
            !Number.isInteger(item.expectedPhotoCount) || item.expectedPhotoCount < 1 ||
            !Number.isInteger(item.imageIndex) || item.imageIndex < 1 || item.imageIndex > item.expectedPhotoCount) {
          throw new Error("Public full-set record failed source, host, image or provenance validation.");
        }
        existingIds.add(item.id);
        const rows = sourceGroups.get(item.sourceId) || [];
        rows.push(item);
        sourceGroups.set(item.sourceId, rows);
        return true;
      });
      for (const [sourceId, rows] of sourceGroups) {
        const expected = rows[0].expectedPhotoCount;
        const indices = new Set(rows.map(item => item.imageIndex));
        if (rows.length !== expected || indices.size !== expected ||
            Array.from({ length: expected }, (_, index) => index + 1).some(index => !indices.has(index)) ||
            rows.some(item => item.expectedPhotoCount !== expected || item.model !== rows[0].model || item.set !== rows[0].set)) {
          throw new Error("Public full-set record count or identity mismatch: " + sourceId);
        }
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  const sourceItems = [...raw.items, ...additions, ...viperGirlsItems, ...fullViperGirlsItems, ...publicFullsetItems];
  const photoByIdentity = new Map();
  const items = [];
  let duplicatePhotoRecordCount = 0;
  for (const item of sourceItems) {
    if (!isPhotoItem(item) || item.metadataConflict || item.extractionStatus === "needs-review") {
      items.push(item);
      continue;
    }
    const identity = setIdentityKey(item);
    if (!identity) {
      items.push(item);
      continue;
    }
    let imageUrl;
    try { imageUrl = new URL(item.originalUrl); }
    catch { items.push(item); continue; }
    imageUrl.hash = "";
    const duplicateKey = JSON.stringify([identity, imageUrl.href]);
    const existing = photoByIdentity.get(duplicateKey);
    if (existing) {
      existing.duplicateRecords ??= [];
      existing.duplicateRecords.push({
        id: item.id,
        sourceId: item.sourceId || null,
        sourceThread: item.sourceThread || null,
        sourcePost: item.sourcePost || null,
        sourcePage: item.sourcePage
      });
      duplicatePhotoRecordCount++;
      continue;
    }
    const retained = { ...item, duplicateRecords: Array.isArray(item.duplicateRecords) ? item.duplicateRecords : [] };
    photoByIdentity.set(duplicateKey, retained);
    items.push(retained);
  }

  const grouped = new Map();
  const setGroups = new Map();
  let unclassifiedCount = 0;

  for (const item of items) {
    const page = Number(item.sourcePage);
    if (!Number.isInteger(page) || page < 1 || page > 999999) {
      throw new Error(`Catalog item ${item.id || "(without id)"} has an invalid sourcePage.`);
    }
    if (!grouped.has(page)) grouped.set(page, []);
    grouped.get(page).push(item);

    if (!item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review") {
      unclassifiedCount++;
      continue;
    }

    const key = setIdentityKey(item);
    if (!key) { unclassifiedCount++; continue; }
    const photo = isPhotoItem(item);
    let group = setGroups.get(key);
    if (!group) {
      group = {
        key,
        model: cleanModelName(item.model),
        set: String(item.set).trim(),
        count: 0,
        firstItem: item,
        sourceOnly: true,
        sourceLinkKind: null,
        sourceUrl: null,
        expectedPhotoCount: expectedPhotoCount(item),
        completeSet: false,
        previewOnly: false,
        completeness: "missing",
        collectionType: "old",
        hasOfficialUpdate: false,
        pageFiles: [],
        searchText: ""
      };
      setGroups.set(key, group);
    }

    const expected = expectedPhotoCount(item);
    if (expected && !group.expectedPhotoCount) group.expectedPhotoCount = expected;
    if (item.completeSet === true) group.completeSet = true;
    if (item.previewOnly === true) group.previewOnly = true;

    if (photo) {
      group.count++;
      group.sourceOnly = false;
      if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
      const pageFile = `pages/page-${String(page).padStart(5, "0")}.json`;
      if (!group.pageFiles.includes(pageFile)) group.pageFiles.push(pageFile);
    }
    if (item.catalogKind === "official-source-link") {
      group.hasOfficialUpdate = true;
      group.collectionType = "new";
      group.sourceLinkKind = "official-source-link";
      group.sourceUrl = item.originalUrl;
      if (!photo && !group.firstItem?.thumbnailUrl) group.firstItem = item;
    } else if (item.catalogKind === "source-post-link" && !group.sourceLinkKind) {
      group.sourceLinkKind = "source-post-link";
      if (!photo && !group.firstItem?.thumbnailUrl) group.firstItem = item;
    }

    group.searchText += " " + [cleanModelName(item.model), item.set, item.label, item.id, item.postId, item.sourcePost].filter(Boolean).join(" ");
  }

  const groups = [...setGroups.values()].map(group => {
    const complete = group.completeSet || (group.expectedPhotoCount && group.count >= group.expectedPhotoCount);
    return {
      ...group,
      completeness: complete ? "complete" : group.count === 0 ? "missing" : group.previewOnly ? "preview" : (group.expectedPhotoCount && group.count < group.expectedPhotoCount) ? "partial" : "available",
      searchText: group.searchText.toLocaleLowerCase("nl-NL")
    };
  }).sort((a,b) => a.model.localeCompare(b.model, "nl") || a.set.localeCompare(b.set, "nl"));

  const setIndex = {
    schemaVersion: 2,
    unclassifiedCount,
    collectionOnlyCount: raw.items.filter(item => item.sourceClassification === "model-only-collection").length,
    nonTargetCount: raw.items.filter(item => item.sourceClassification === "non-target").length,
    models: [...new Set(groups.map(group => group.model))].sort((a,b) => a.localeCompare(b, "nl")),
    groups
  };

  const pagesDir = path.join(publicDataDir, "pages");
  await fs.mkdir(pagesDir, { recursive: true });
  for (const name of await fs.readdir(pagesDir)) {
    if (/^page-\d{5}\.json$/.test(name)) await fs.rm(path.join(pagesDir, name));
  }

  const pageFiles = [];
  let writtenItems = 0;
  for (const [page, pageItems] of [...grouped.entries()].sort((a, b) => a[0] - b[0])) {
    const filename = `page-${String(page).padStart(5, "0")}.json`;
    await atomicJson(path.join(pagesDir, filename), { schemaVersion: 1, sourcePage: page, items: pageItems });
    pageFiles.push(`pages/${filename}`);
    writtenItems += pageItems.length;
  }
  if (writtenItems !== items.length || pageFiles.length === 0) {
    throw new Error("Catalog chunk validation failed; refusing to publish an incomplete manifest.");
  }

  await atomicJson(path.join(publicDataDir, "set-index.json"), setIndex);
  const manifest = {
    schemaVersion: 2,
    indexFile: "set-index.json",
    sourceThread: raw.sourceThread || items.find(item => item.sourceThread)?.sourceThread || null,
    sourceThreads: [...new Set([...(raw.sourceThreads || []), ...items.map(item => item.sourceThread).filter(Boolean)])],
    generatedAt: raw.updatedAt || raw.generatedAt || new Date().toISOString(),
    itemCount: items.length,
    directImageCount: items.filter(item => item.originalKind === "direct-image").length,
    viewerLinkCount: items.filter(item => item.originalKind === "image-viewer").length,
    modelCount: new Set(groups.map(group => group.model)).size,
    setCount: groups.length,
    officialSourceLinkCount: items.filter(item => item.catalogKind === "official-source-link").length,
    viperGirlsSourcePostCount: items.filter(item => item.catalogKind === "source-post-link").length,
    fullViperGirlsImageCount: items.filter(item => item.catalogKind === "fullset-image" && String(item.sourceId || "").startsWith("vipergirls-")).length,
    publicFullsetImageCount: publicFullsetItems.length,
    duplicatePhotoRecordCount,
    pageFiles
  };
  await atomicJson(path.join(publicDataDir, "catalog.json"), manifest);

  for (const relative of pageFiles) {
    const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, relative), "utf8"));
    if (!Array.isArray(chunk.items) || chunk.items.length === 0) {
      throw new Error(`Generated catalog chunk is invalid: ${relative}`);
    }
  }
  return {
    manifest,
    writtenItems,
    pageCount: pageFiles.length,
    addedOfficialItems: additions.length,
    addedFullViperGirlsItems: fullViperGirlsItems.length,
    addedPublicFullsetItems: publicFullsetItems.length,
    duplicatePhotoRecordCount
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await buildCatalog();
  console.log(JSON.stringify({
    itemCount: result.writtenItems,
    pageCount: result.pageCount,
    addedOfficialItems: result.addedOfficialItems,
    addedFullViperGirlsItems: result.addedFullViperGirlsItems,
    addedPublicFullsetItems: result.addedPublicFullsetItems,
    duplicatePhotoRecordCount: result.duplicatePhotoRecordCount,
    modelCount: result.manifest.modelCount,
    setCount: result.manifest.setCount
  }, null, 2));
}
