import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanModelName, expectedPhotoCount, isPhotoItem, normalizeModelName, normalizeSetName, setIdentityKey } from "../src/set-identity.js";
import { exactImageKey } from "../crawler/dedupe.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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
  approvalsFile = path.join(ROOT, "data/review-approvals.json")
} = {}) {
  const raw = JSON.parse(await fs.readFile(sourceFile, "utf8"));
  if (!raw || !Array.isArray(raw.items) || raw.items.length === 0) {
    throw new Error("Canonical catalog is missing or has no items; refusing to publish an empty gallery.");
  }

  // Add verified official metadata-only links without modifying the large canonical archive.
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
  let approvedIds = new Set();
  try {
    const approvals = JSON.parse(await fs.readFile(approvalsFile, "utf8"));
    if (!Array.isArray(approvals.approvedIds)) throw new Error("Review approvals file must contain approvedIds.");
    approvedIds = new Set(approvals.approvedIds);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const existingIds = new Set(raw.items.map(item => item.id));
  const additions = officialItems.filter(item => {
    if (!item.id || existingIds.has(item.id)) return false;
    if (item.catalogKind !== "official-source-link" || item.originalKind !== "official-sample-page" || item.sourceId !== "tokyodoll-official-updates" || item.thumbnailUrl !== null || !/^https:\/\/www\.tokyodoll\.tv\/sample_\d+\.html$/.test(item.originalUrl || "")) {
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
      if (!Array.isArray(full.items)) throw new Error("ViperGirls full-set file must contain an items array.");
      fullViperGirlsItems = full.items.filter(item => {
        if (!item.id || existingIds.has(item.id)) return false;
        const thread = new URL(item.sourceThread);
        const post = new URL(item.sourcePost);
        const page = new URL(item.sourcePageUrl);
        const thumbnail = new URL(item.thumbnailUrl);
        const original = new URL(item.originalUrl);
        const pixhostThumbnail = /^t\d+\.pixhost\.cc$/i.test(thumbnail.hostname) && /^\/thumbs\//i.test(thumbnail.pathname);
        const imxThumbnail = thumbnail.hostname === "image.imx.to" && /^\/u\/[ti]\//i.test(thumbnail.pathname);
        const pixhostOriginal = (original.hostname === "pixhost.cc" && /^\/show\/.+\.(?:jpe?g|png|webp)$/i.test(original.pathname)) ||
          (/^img\d+\.pixhost\.cc$/i.test(original.hostname) && /^\/images\/.+\.(?:jpe?g|png|webp)$/i.test(original.pathname));
        const imxViewer = original.hostname === "imx.to" && /^\/i\/[a-z0-9]+$/i.test(original.pathname);
        const kindValid = (pixhostOriginal && item.originalKind === "direct-image" && item.resolutionStatus === "direct-link-confirmed") ||
          (imxViewer && item.originalKind === "image-viewer" && item.resolutionStatus === "viewer-link-unresolved");
        const postId = post.searchParams.get("p") || post.hash.match(/post(\d+)/)?.[1] || "";
        if (thread.protocol !== "https:" || thread.hostname !== "vipergirls.to" ||
            post.protocol !== "https:" || post.hostname !== "vipergirls.to" ||
            page.protocol !== "https:" || page.hostname !== "vipergirls.to" ||
            !(pixhostThumbnail || imxThumbnail) || original.protocol !== "https:" || !kindValid ||
            !/^vipergirls-[a-z0-9-]+$/.test(item.sourceId || "") ||
            item.sourceHost !== original.hostname || String(postId) !== String(item.postId) ||
            item.catalogKind !== "fullset-image" || !isPhotoItem(item) ||
            !item.model || !item.set || !Number.isInteger(Number(item.sourcePage)) ||
            typeof item.completeSet !== "boolean" || typeof item.previewOnly !== "boolean") {
          throw new Error("ViperGirls full-set record failed exact source, post, host, image or provenance validation.");
        }
        existingIds.add(item.id);
        return true;
      });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  const officialSetKeys = new Set(officialItems.map(item => setIdentityKey(item)).filter(Boolean));
  const allItems = [...raw.items, ...additions, ...viperGirlsItems, ...fullViperGirlsItems];
  const excludedSourceItems = allItems.filter(item => item.sourceClassification === "non-target");
  const preferredFullSetKeys = new Set(fullViperGirlsItems.filter(item => item.completeSet === true).map(item => setIdentityKey(item)).filter(Boolean));
  let supersededPhotoRecordCount = 0;
  const sourceItems = allItems.filter(item => {
    if (item.sourceClassification === "non-target") return false;
    if (isPhotoItem(item) && item.catalogKind !== "fullset-image" && preferredFullSetKeys.has(setIdentityKey(item))) {
      supersededPhotoRecordCount++;
      return false;
    }
    return true;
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
    const imageKey = exactImageKey(item);
    if (!identity || !imageKey) {
      items.push(item);
      continue;
    }
    const duplicateKey = JSON.stringify([identity, imageKey]);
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
  const collectionGroups = new Map();
  let unclassifiedCount = 0;
  for (const item of items) {
    const page = Number(item.sourcePage);
    if (!Number.isInteger(page) || page < 1 || page > 999999) {
      throw new Error(`Catalog item ${item.id || "(without id)"} has an invalid sourcePage.`);
    }
    if (!grouped.has(page)) grouped.set(page, []);
    grouped.get(page).push(item);

    if (item.sourceClassification === "model-only-collection" && item.model && item.sourceCollectionLabel) {
      const modelName = cleanModelName(item.model);
      const key = JSON.stringify([normalizeModelName(item.model), null, "model-only-collection", item.sourceCollectionLabel]);
      let group = collectionGroups.get(key);
      if (!group) {
        group = { key, model: modelName, set: null, collectionOnly: true, collectionLabel: item.sourceCollectionLabel, collectionType: "old", count: 0, firstItem: item, sourceOnly: false, sourceLinkKind: null, sourceUrl: null, pageFiles: [], searchText: "" };
        collectionGroups.set(key, group);
      }
      group.count++;
      const pageFile = `pages/page-${String(page).padStart(5, "0")}.json`;
      if (!group.pageFiles.includes(pageFile)) group.pageFiles.push(pageFile);
      group.searchText += " " + [modelName, item.sourceCollectionLabel, item.label, item.id, item.postId, item.sourcePost].filter(Boolean).join(" ");
      continue;
    }

    const approvedBySample = Boolean(item.id && approvedIds.has(item.id) && item.model && item.set);
    if (!item.model || !item.set || (!approvedBySample && (item.metadataConflict || item.extractionStatus === "needs-review"))) {
      unclassifiedCount++;
      continue;
    }
    const identity = setIdentityKey(item);
    if (!identity) { unclassifiedCount++; continue; }
    const modelName = cleanModelName(item.model);
    const setName = normalizeSetName(item.set);
    let group = setGroups.get(identity);
    if (!group) {
      group = {
        key: identity, model: modelName, set: setName,
        collectionType: officialSetKeys.has(identity) ? "new" : "old",
        count: 0, firstItem: item, sourceOnly: true, sourceLinkKind: null, sourceUrl: null,
        expectedPhotoCount: expectedPhotoCount(item), completeSet: false, previewOnly: false,
        pageFiles: [], searchText: ""
      };
      setGroups.set(identity, group);
    }
    if (officialSetKeys.has(identity)) group.collectionType = "new";
    const sourcePriority = { "source-post-link": 1, "official-source-link": 2 };
    if (sourcePriority[item.catalogKind] && sourcePriority[item.catalogKind] > (sourcePriority[group.sourceLinkKind] || 0)) {
      group.sourceLinkKind = item.catalogKind;
      group.sourceUrl = item.originalUrl || item.sourcePost || null;
    }
    const expected = expectedPhotoCount(item);
    if (expected && !group.expectedPhotoCount) group.expectedPhotoCount = expected;
    if (item.completeSet === true) group.completeSet = true;
    if (item.previewOnly === true) group.previewOnly = true;
    const pageFile = `pages/page-${String(page).padStart(5, "0")}.json`;
    if (!group.pageFiles.includes(pageFile)) group.pageFiles.push(pageFile);
    if (isPhotoItem(item)) {
      group.count++;
      group.sourceOnly = false;
      if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
    }
    group.searchText += " " + [modelName, setName, item.label, item.id, item.postId, item.sourcePost].filter(Boolean).join(" ");
  }
  const allGroups = [
    ...[...setGroups.values()].map(group => {
      const complete = group.completeSet || (group.expectedPhotoCount && group.count >= group.expectedPhotoCount);
      return {
        ...group,
        sourceOnly: group.count === 0,
        completeness: complete ? "complete" : group.count === 0 ? "missing" : group.previewOnly ? "preview" : (group.expectedPhotoCount && group.count < group.expectedPhotoCount) ? "partial" : "available",
        searchText: group.searchText.toLocaleLowerCase("nl-NL")
      };
    }),
    ...[...collectionGroups.values()].map(group => ({ ...group, searchText: group.searchText.toLocaleLowerCase("nl-NL") }))
  ];
  const setIndex = {
    schemaVersion: 1,
    unclassifiedCount,
    collectionOnlyCount: [...collectionGroups.values()].reduce((sum, group) => sum + group.count, 0),
    models: [...new Set(allGroups.map(group => group.model))].sort((a,b) => a.localeCompare(b, "nl")),
    groups: allGroups.sort((a,b) => a.model.localeCompare(b.model, "nl") || String(a.set || a.collectionLabel).localeCompare(String(b.set || b.collectionLabel), "nl"))
  };

  const pagesDir = path.join(publicDataDir, "pages");
  await fs.mkdir(pagesDir, { recursive: true });
  // Remove only generated page chunks, leaving unrelated files untouched.
  for (const name of await fs.readdir(pagesDir)) {
    if (/^page-\d{5}\.json$/.test(name)) await fs.rm(path.join(pagesDir, name));
  }

  const pageFiles = [];
  let writtenItems = 0;
  for (const [page, items] of [...grouped.entries()].sort((a, b) => a[0] - b[0])) {
    const filename = `page-${String(page).padStart(5, "0")}.json`;
    await atomicJson(path.join(pagesDir, filename), { schemaVersion: 1, sourcePage: page, items });
    pageFiles.push(`pages/${filename}`);
    writtenItems += items.length;
  }
  if (writtenItems !== items.length || pageFiles.length === 0) {
    throw new Error("Catalog chunk validation failed; refusing to publish an incomplete manifest.");
  }

  await atomicJson(path.join(publicDataDir, "set-index.json"), setIndex);
  if (approvedIds.size) await atomicJson(path.join(publicDataDir, "review-approvals.json"), { schemaVersion: 1, approvedIds: [...approvedIds] });
  const manifest = {
    schemaVersion: 1,
    indexFile: "set-index.json",
    sourceThread: raw.sourceThread || items.find(item => item.sourceThread)?.sourceThread || null,
    sourceThreads: [...new Set([...(raw.sourceThreads || []), ...items.map(item => item.sourceThread).filter(Boolean)])],
    generatedAt: raw.updatedAt || raw.generatedAt || new Date().toISOString(),
    itemCount: items.length,
    excludedNonTargetItemCount: excludedSourceItems.length,
    collectionOnlyItemCount: [...collectionGroups.values()].reduce((sum, group) => sum + group.count, 0),
    collectionCount: collectionGroups.size,
    directImageCount: items.filter(item => item.originalKind === "direct-image").length,
    viewerLinkCount: items.filter(item => item.originalKind === "image-viewer").length,
    modelCount: new Set(allGroups.map(group => group.model).filter(Boolean)).size,
    setCount: setGroups.size,
    officialSourceLinkCount: items.filter(item => item.catalogKind === "official-source-link").length,
    viperGirlsSourcePostCount: items.filter(item => item.catalogKind === "source-post-link").length,
    fullViperGirlsImageCount: items.filter(item => item.catalogKind === "fullset-image").length,
    duplicatePhotoRecordCount,
    supersededPhotoRecordCount,
    pageFiles,
    approvalFile: approvedIds.size ? "review-approvals.json" : null
  };
  await atomicJson(path.join(publicDataDir, "catalog.json"), manifest);

  // Verify every manifest entry exists and contains the expected item array.
  for (const relative of pageFiles) {
    const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, relative), "utf8"));
    if (!Array.isArray(chunk.items) || chunk.items.length === 0) {
      throw new Error(`Generated catalog chunk is invalid: ${relative}`);
    }
  }
  return { manifest, writtenItems, pageCount: pageFiles.length, addedOfficialItems: additions.length, addedFullViperGirlsItems: items.filter(item => item.catalogKind === "fullset-image").length, duplicatePhotoRecordCount, supersededPhotoRecordCount, excludedNonTargetItems: excludedSourceItems.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await buildCatalog();
  console.log(JSON.stringify({
    itemCount: result.writtenItems,
    pageCount: result.pageCount,
    addedOfficialItems: result.addedOfficialItems,
    addedFullViperGirlsItems: result.addedFullViperGirlsItems,
    duplicatePhotoRecordCount: result.duplicatePhotoRecordCount,
    supersededPhotoRecordCount: result.supersededPhotoRecordCount,
    excludedNonTargetItems: result.excludedNonTargetItems,
    modelCount: result.manifest.modelCount,
    setCount: result.manifest.setCount
  }, null, 2));
}
