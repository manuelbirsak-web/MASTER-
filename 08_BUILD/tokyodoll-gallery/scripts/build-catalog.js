import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanModelName, expectedPhotoCount, isPhotoItem, setIdentityKey } from "../src/set-identity.js";
import { buildAddedDateMap } from "../src/gallery-added-date.js";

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
  girlsReleasedFile = sourceFile === path.join(ROOT, "data/catalog.json") ? path.join(ROOT, "data/girlsreleased-batch1.json") : null,
  addedDateBaselineFile = path.join(ROOT, "data/gallery-added-date-baseline.json")
} = {}) {
  const raw = JSON.parse(await fs.readFile(sourceFile, "utf8"));
  if (!raw || !Array.isArray(raw.items) || raw.items.length === 0) {
    throw new Error("Canonical catalog is missing or has no items; refusing to publish an empty gallery.");
  }

  const previousSetIndexFile = path.join(publicDataDir, "set-index.json");
  let previousSetGroups = [];
  try {
    const previousIndex = JSON.parse(await fs.readFile(previousSetIndexFile, "utf8"));
    if (previousIndex.schemaVersion === 2 && Array.isArray(previousIndex.groups)) previousSetGroups = previousIndex.groups;
  } catch (error) {
    if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
  }
  const today = new Date().toISOString().slice(0, 10);
  const dateBaseline = JSON.parse(await fs.readFile(addedDateBaselineFile, "utf8"));
  if (dateBaseline.schemaVersion !== 1 || dateBaseline.kind !== "gallery-added-date-baseline" ||
      !dateBaseline.dates || typeof dateBaseline.dates !== "object" || Array.isArray(dateBaseline.dates) ||
      !Array.isArray(dateBaseline.sourceSnapshots) || dateBaseline.sourceSnapshots.length < 2) {
    throw new Error("Gallery addition-date baseline is missing or has an invalid schema.");
  }
  const migrationDate = today;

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

  let girlsReleasedItems = [];
  if (girlsReleasedFile) {
    try {
      const batch = JSON.parse(await fs.readFile(girlsReleasedFile, "utf8"));
      if (batch.schemaVersion !== 1 || batch.sourceId !== "girlsreleased-tokyodoll" ||
          batch.site !== "tokyodoll.tv" || !Array.isArray(batch.sets) ||
          batch.sets.length !== batch.setCount) {
        throw new Error("GirlsReleased batch has an invalid schema.");
      }
      const setIds = new Set();
      const photoIds = new Set();
      let photoCount = 0;
      batch.sets.forEach(([setId, setLabel, model, photos], setIndex) => {
        if (!Number.isSafeInteger(setId) || !String(setLabel).trim() ||
            !String(model).trim() || !Array.isArray(photos) || !photos.length ||
            setIds.has(setId)) throw new Error("GirlsReleased set identity or shape is invalid.");
        setIds.add(setId);
        const setName = String(setLabel).replace(/^Set\s+/i, "").trim();
        const setUrl = `https://girlsreleased.com/set/${setId}`;
        photos.forEach(([photoId, thumbnailUrl, originalUrl, filename], photoIndex) => {
          let thumbnail, original;
          try { thumbnail = new URL(thumbnailUrl); original = new URL(originalUrl); }
          catch { throw new Error("GirlsReleased photo contains an invalid URL."); }
          const pixhost = original.protocol === "https:" && original.hostname === "pixhost.cc" &&
            original.pathname.startsWith("/show/") && thumbnail.protocol === "https:" &&
            /^t\d+\.pixhost\.cc$/i.test(thumbnail.hostname) && thumbnail.pathname.startsWith("/thumbs/");
          const imx = original.protocol === "https:" && original.hostname === "imx.to" &&
            /^\/i\/[a-z0-9]+$/i.test(original.pathname) && thumbnail.protocol === "https:" &&
            thumbnail.hostname === "imx.to" && /^\/u\/t\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9]+\.jpg$/i.test(thumbnail.pathname);
          if (!Number.isSafeInteger(photoId) || photoIds.has(photoId) ||
              !(pixhost || imx) || !String(filename).trim()) {
            throw new Error(`GirlsReleased photo ${photoId} failed identity or host validation.`);
          }
          photoIds.add(photoId);
          photoCount++;
          const itemId = `gr-${setId}-${photoId}`;
          if (existingIds.has(itemId)) {
            throw new Error(`GirlsReleased catalog ID collision: ${itemId} already exists in another source.`);
          }
          existingIds.add(itemId);
          girlsReleasedItems.push({
            id: itemId,
            sourceId: "girlsreleased-tokyodoll",
            sourceThread: setUrl,
            sourcePage: 400001 + setIndex,
            sourcePost: setUrl,
            sourcePageUrl: setUrl,
            postId: String(setId),
            model: String(model).normalize("NFKC").replace(/\s+/g, " ").trim(),
            set: setName,
            label: `${model} - ${setLabel} - ${filename || `Photo ${photoIndex + 1}`}`,
            thumbnailUrl,
            originalUrl,
            originalKind: pixhost ? "direct-image" : "image-viewer",
            resolutionStatus: pixhost ? "direct-link-confirmed" : "viewer-link-confirmed",
            catalogKind: "fullset-image",
            extractionStatus: "parsed-from-reviewed-static-export",
            sourceHost: original.hostname,
            completeSet: true,
            expectedPhotoCount: photos.length
          });
        });
      });
      if (photoCount !== batch.photoReferenceCount) {
        throw new Error(`GirlsReleased photo count mismatch: expected ${batch.photoReferenceCount}, found ${photoCount}.`);
      }
    } catch (error) {
      throw error;
    }
  }

  const sourceItems = [...raw.items, ...additions, ...viperGirlsItems, ...fullViperGirlsItems, ...girlsReleasedItems].map(item => {
    if (!isPhotoItem(item) || Number(item.sourcePage) < 1000) return item;
    const identity = setIdentityKey(item);
    const isExistingSet = Boolean(identity && Object.prototype.hasOwnProperty.call(dateBaseline.dates, identity));
    return { ...item, galleryAdditionKind: isExistingSet ? "existing-set" : "new-set" };
  });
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
        sourcePage: item.sourcePage,
        sourceHost: item.sourceHost || null,
        originalKind: item.originalKind || null,
        resolutionStatus: item.resolutionStatus || null,
        galleryAdditionKind: item.galleryAdditionKind || null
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
        hasGirlsReleasedSource: false,
        girlsReleasedSourceUrl: null,
        expectedPhotoCount: expectedPhotoCount(item),
        completeSet: false,
        previewOnly: false,
        completeness: "missing",
        collectionType: "old",
        hasOfficialUpdate: false,
        pageFiles: [],
        searchTerms: new Set(),
        sourceIds: new Set(),
        existingSetAdditionCount: 0,
        newSetAdditionCount: 0
      };
      setGroups.set(key, group);
    }

    if (item.sourceId) group.sourceIds.add(item.sourceId);
    for (const duplicate of item.duplicateRecords || []) if (duplicate.sourceId) group.sourceIds.add(duplicate.sourceId);
    if (photo && item.galleryAdditionKind === "existing-set") group.existingSetAdditionCount++;
    if (photo && item.galleryAdditionKind === "new-set") group.newSetAdditionCount++;
    const girlsReleasedRecord = item.sourceId === "girlsreleased-tokyodoll"
      ? item
      : (item.duplicateRecords || []).find(record => record.sourceId === "girlsreleased-tokyodoll");
    if (girlsReleasedRecord) {
      group.hasGirlsReleasedSource = true;
      group.girlsReleasedSourceUrl = girlsReleasedRecord.sourcePost || girlsReleasedRecord.sourceThread || group.girlsReleasedSourceUrl;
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

    const searchModel = cleanModelName(item.model);
    const searchSet = String(item.set || "").trim();
    for (const term of [searchModel, searchSet, searchModel && searchSet ? searchModel + " " + searchSet : "", item.label, item.postId, item.sourcePost]) {
      if (term) group.searchTerms.add(String(term).trim());
    }
  }

  const baseline = JSON.parse(await fs.readFile(path.join(ROOT, "data/baseline-set-index.json"), "utf8"));
  const originalSingles = new Set(baseline.onePhotoSets.map(setIdentityKey));
  const addedDates = buildAddedDateMap([...setGroups.values()], previousSetGroups, migrationDate, today, dateBaseline.dates);
  const groups = [...setGroups.values()].map(group => {
    const complete = group.completeSet || (group.expectedPhotoCount && group.count >= group.expectedPhotoCount);
    const { searchTerms, firstItem, ...groupData } = group;
    return {
      ...groupData,
      sourceIds: [...group.sourceIds].sort(),
      firstItem: firstItem ? {
        thumbnailUrl: firstItem.thumbnailUrl || null,
        catalogKind: firstItem.catalogKind || null,
        sourceId: firstItem.sourceId || null
      } : null,
      addedAt: addedDates.get(group.key),
      expandedFromSingle: group.count > 1 && originalSingles.has(group.key),
      completeness: complete ? "complete" : group.count === 0 ? "missing" : group.previewOnly ? "preview" : (group.expectedPhotoCount && group.count < group.expectedPhotoCount) ? "partial" : "available",
      searchText: [...searchTerms].join(" ").toLocaleLowerCase("nl-NL")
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
    fullViperGirlsImageCount: items.filter(item => item.catalogKind === "fullset-image" && item.sourceId !== "girlsreleased-tokyodoll").length,
    girlsReleasedImageCount: items.reduce((count, item) =>
      count + (item.sourceId === "girlsreleased-tokyodoll" ? 1 : 0) +
      (item.duplicateRecords || []).filter(record => record.sourceId === "girlsreleased-tokyodoll").length, 0),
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
    addedFullViperGirlsItems: items.filter(item => item.catalogKind === "fullset-image" && item.sourceId !== "girlsreleased-tokyodoll").length,
    addedGirlsReleasedItems: girlsReleasedItems.length,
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
    addedGirlsReleasedItems: result.addedGirlsReleasedItems,
    duplicatePhotoRecordCount: result.duplicatePhotoRecordCount,
    modelCount: result.manifest.modelCount,
    setCount: result.manifest.setCount
  }, null, 2));
}
