import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanModelName, expectedPhotoCount, isPhotoItem, setIdentityKey } from "../src/set-identity.js";
import { buildAddedDateMap } from "../src/gallery-added-date.js";
import { IMAGE_LINK_STATUS, buildStatusMap, collectImageUrlTargets, normalizeImageUrl, statusName, validationReportMatches } from "./image-link-validation-core.js";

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
  publicFullsetsFile = null,
  sourceReplacementsFile = null,
  imageValidationFile = null,
  addedDateBaselineFile = path.join(ROOT, "data/gallery-added-date-baseline.json"),
  releaseScopeFile = path.join(ROOT, "data/release-scope.json")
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
  // Fallback only for legacy groups absent from the committed historical snapshots.
  const migrationDate = today;

  let baseItems = raw.items.map(item => ({ ...item }));
  if (releaseScopeFile) {
    const scope = JSON.parse(await fs.readFile(releaseScopeFile, "utf8"));
    if (scope.schemaVersion !== 1 || scope.kind !== "gallery-release-scope" ||
        !Array.isArray(scope.deferredSets) || !Array.isArray(scope.removedSets) ||
        scope.release?.mode !== "partial") throw new Error("Gallery release scope has an invalid schema.");
    const removed = new Set(scope.removedSets.map(x => JSON.stringify([
      cleanModelName(x.model).toLowerCase(), String(x.set || "").trim().toUpperCase()
    ])));
    if (removed.size !== 1 || !removed.has(JSON.stringify(["adriana c", "VIP 014A"])) || scope.deferredSets.length !== 29) {
      throw new Error("Release scope must contain 29 deferred sets and Adriana C VIP 014A as the sole removed set.");
    }
    const deferredKeys = new Set(scope.deferredSets.map(x => JSON.stringify([
      cleanModelName(x.model).toLowerCase(), String(x.set || "").trim().toUpperCase()
    ])));
    if (deferredKeys.size !== 29 || [...deferredKeys].some(key => removed.has(key))) {
      throw new Error("Release scope contains duplicate or overlapping exclusions.");
    }
    const excluded = new Set([...removed, ...deferredKeys]);
    baseItems = baseItems.filter(item => !excluded.has(JSON.stringify([
      cleanModelName(item.model).toLowerCase(), String(item.set || "").trim().toUpperCase()
    ])));
  }
  let sourceReplacementCount = 0;
  let supersededSourceRecordCount = 0;
  if (sourceReplacementsFile) {
    const replacementData = JSON.parse(await fs.readFile(sourceReplacementsFile, "utf8"));
    if (replacementData.schemaVersion !== 1 || replacementData.kind !== "source-replacements" ||
        !Array.isArray(replacementData.replacements) || !Array.isArray(replacementData.superseded) ||
        !Array.isArray(replacementData.setEvidence)) {
      throw new Error("Source replacement file has an invalid schema.");
    }
    const rawById = new Map(baseItems.map(item => [item.id, item]));
    const replacementById = new Map();
    const supersededById = new Map();
    const replacementGroups = new Map();
    for (const replacement of replacementData.replacements) {
      const target = rawById.get(replacement.targetId);
      let thread, original, thumbnail;
      try {
        thread = new URL(replacement.sourceThread);
        original = new URL(replacement.originalUrl);
        thumbnail = new URL(replacement.thumbnailUrl);
      } catch { throw new Error("Source replacement contains an invalid URL."); }
      if (!target || replacementById.has(replacement.targetId) || !replacement.model || !replacement.set ||
          target.model !== replacement.model || target.set !== replacement.set ||
          String(target.postId) !== String(replacement.targetPostId) || target.sourceHost !== "viper.click" ||
          thread.protocol !== "https:" || !["girlsreleased.com","www.girlsreleased.com"].includes(thread.hostname) ||
          thread.pathname !== "/set/" + String(replacement.sourceRecordId) ||
          replacement.sourcePageUrl !== replacement.sourceThread ||
          original.protocol !== "https:" || original.hostname !== "pixhost.cc" || !/^\/show\//i.test(original.pathname) ||
          thumbnail.protocol !== "https:" || thumbnail.hostname !== "t3.pixhost.cc" || !/^\/thumbs\//i.test(thumbnail.pathname) ||
          !/^public-girlsreleased-[a-z0-9-]+$/.test(replacement.sourceId || "") ||
          !Number.isInteger(replacement.expectedPhotoCount) || replacement.expectedPhotoCount < 1 ||
          !Number.isInteger(replacement.imageIndex) || replacement.imageIndex < 1 ||
          replacement.imageIndex > replacement.expectedPhotoCount) {
        throw new Error("Source replacement failed target, source, image-host or identity validation.");
      }
      replacementById.set(replacement.targetId, replacement);
      const rows = replacementGroups.get(replacement.sourceId) || [];
      rows.push(replacement);
      replacementGroups.set(replacement.sourceId, rows);
    }
    for (const [sourceId, rows] of replacementGroups) {
      const expected = rows[0].expectedPhotoCount;
      const indices = new Set(rows.map(item => item.imageIndex));
      if (rows.length !== expected || indices.size !== expected ||
          Array.from({ length: expected }, (_, index) => index + 1).some(index => !indices.has(index)) ||
          rows.some(item => item.expectedPhotoCount !== expected || item.model !== rows[0].model || item.set !== rows[0].set)) {
        throw new Error("Source replacement count or set identity mismatch: " + sourceId);
      }
    }
    for (const entry of replacementData.superseded) {
      const target = rawById.get(entry.targetId);
      if (!target || supersededById.has(entry.targetId) || replacementById.has(entry.targetId) ||
          target.model !== entry.model || target.set !== entry.set ||
          String(target.postId) !== String(entry.sourcePostId) ||
          target.sourceHost !== "viper.click" || !entry.reason || !entry.supersededBySourceId) {
        throw new Error("Superseded source record failed target or provenance validation.");
      }
      supersededById.set(entry.targetId, entry);
    }
    for (const evidence of replacementData.setEvidence) {
      const thread = new URL(evidence.sourceThread);
      const targets = baseItems.filter(item => item.model === evidence.model && item.set === evidence.set &&
        item.sourceId === evidence.targetSourceId && String(item.postId) === String(evidence.targetPostId) &&
        isPhotoItem(item));
      if (!["girlsreleased.com","www.girlsreleased.com"].includes(thread.hostname) ||
          thread.protocol !== "https:" || thread.pathname !== "/set/" + String(evidence.sourceRecordId) ||
          evidence.sourcePageUrl !== evidence.sourceThread ||
          !Number.isInteger(evidence.declaredPhotoCount) || evidence.declaredPhotoCount < 1 ||
          targets.length !== evidence.targetImageCount || targets.length !== evidence.declaredPhotoCount) {
        throw new Error("Set completeness evidence failed source or target-count validation.");
      }
      for (const target of targets) {
        target.expectedPhotoCount = evidence.declaredPhotoCount;
        target.completeSet = true;
        target.completenessEvidenceSource = evidence.sourceThread;
        target.completenessEvidenceSourceId = evidence.sourceId;
        target.completenessEvidenceImageCount = evidence.declaredPhotoCount;
      }
    }
    baseItems = baseItems.map(item => {
      const replacement = replacementById.get(item.id);
      if (replacement) {
        sourceReplacementCount++;
        return {
          ...item,
          replacedOriginalUrl: item.originalUrl,
          replacedThumbnailUrl: item.thumbnailUrl,
          replacedSourceHost: item.sourceHost,
          originalUrl: replacement.originalUrl,
          thumbnailUrl: replacement.thumbnailUrl,
          originalKind: "image-viewer",
          resolutionStatus: "viewer-link-unresolved",
          sourceHost: "pixhost.cc",
          expectedPhotoCount: replacement.expectedPhotoCount,
          completeSet: true,
          mirrorSourceId: replacement.sourceId,
          mirrorSourceThread: replacement.sourceThread,
          mirrorSourceRecordId: replacement.sourceRecordId,
          mirrorImageIndex: replacement.imageIndex
        };
      }
      const superseded = supersededById.get(item.id);
      if (superseded) {
        supersededSourceRecordCount++;
        return {
          ...item,
          supersededOriginalUrl: item.originalUrl,
          supersededThumbnailUrl: item.thumbnailUrl,
          originalUrl: null,
          thumbnailUrl: null,
          originalKind: "superseded-source-record",
          resolutionStatus: "superseded-duplicate-source",
          extractionStatus: "superseded",
          catalogKind: "superseded-source-record",
          supersededBySourceId: superseded.supersededBySourceId,
          supersededByPostId: superseded.supersededByPostId,
          supersededReason: superseded.reason
        };
      }
      return item;
    });
    if (sourceReplacementCount !== replacementData.replacements.length ||
        supersededSourceRecordCount !== replacementData.superseded.length) {
      throw new Error("Source replacement overlay did not apply every declared record.");
    }
    for (const evidence of replacementData.setEvidence) {
      const audit = replacementData.superseded.filter(item => item.supersededBySourceId === evidence.sourceId);
      const primary = baseItems.find(item => item.model === evidence.model && item.set === evidence.set &&
        item.sourceId === evidence.targetSourceId && String(item.postId) === String(evidence.targetPostId) &&
        isPhotoItem(item));
      if (primary && audit.length) {
        primary.supersededSourceRecords = audit.map(item => ({
          id: item.targetId, sourcePostId: item.sourcePostId,
          reason: item.reason, sourceId: item.supersededBySourceId
        }));
      }
    }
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
  const existingIds = new Set(baseItems.map(item => item.id));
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
        const pixhostShowOriginal = original.hostname === "pixhost.cc" && /^\/show\/.+\.(?:jpe?g|png|webp)$/i.test(original.pathname);
        const pixhostDirectOriginal = /^img\d+\.pixhost\.cc$/i.test(original.hostname) && /^\/images\/.+\.(?:jpe?g|png|webp)$/i.test(original.pathname);
        const imxViewer = original.hostname === "imx.to" && /^\/i\/[a-z0-9]+$/i.test(original.pathname);
        const imageKindValid = (pixhostShowOriginal && item.originalKind === "image-viewer" && item.resolutionStatus === "viewer-link-unresolved") ||
          (pixhostDirectOriginal && item.originalKind === "direct-image" && item.resolutionStatus === "direct-link-confirmed") ||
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
        const imageKindValid = (pixhostOriginal && item.originalKind === "image-viewer" && item.resolutionStatus === "viewer-link-unresolved") ||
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

  const sourceItems = [...baseItems, ...additions, ...viperGirlsItems, ...fullViperGirlsItems, ...publicFullsetItems];
  const photoByIdentity = new Map();
  let items = [];
  let duplicatePhotoRecordCount = supersededSourceRecordCount;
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

  let imageValidationReport = null;
  let imageValidationTargets = [];
  let imageValidationMap = new Map();
  let imageValidationValid = false;
  if (imageValidationFile) {
    try { imageValidationReport = JSON.parse(await fs.readFile(imageValidationFile, "utf8")); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
    imageValidationTargets = collectImageUrlTargets(items);
    const imageValidationReportMatches = validationReportMatches(imageValidationReport, imageValidationTargets);
    const imageValidationAgeMs = Date.now() - Date.parse(imageValidationReport?.checkedAt || "");
    const imageValidationFresh = Number.isFinite(imageValidationAgeMs) && imageValidationAgeMs >= 0 && imageValidationAgeMs < 24 * 60 * 60 * 1000;
    imageValidationValid = imageValidationReportMatches && imageValidationFresh;
    imageValidationMap = imageValidationValid ? buildStatusMap(imageValidationReport, imageValidationTargets) : new Map();
    items = items.map(item => {
      const photo = isPhotoItem(item);
      const officialPreview = item.catalogKind === "official-source-link" && item.thumbnailUrl && item.originalUrl;
      if (!photo && !officialPreview) return item;
      const thumbUrl = normalizeImageUrl(item.thumbnailUrl);
      const originalUrl = normalizeImageUrl(item.originalUrl);
      const thumbCode = imageValidationMap.get(thumbUrl) ?? IMAGE_LINK_STATUS.UNVERIFIED;
      const originalCode = imageValidationMap.get(originalUrl) ?? IMAGE_LINK_STATUS.UNVERIFIED;
      return { ...item, thumbnailAvailability: statusName(thumbCode), originalAvailability: statusName(originalCode) };
    });
  } else {
    items = items.map(item => {
      if (!isPhotoItem(item) && !(item.catalogKind === "official-source-link" && item.thumbnailUrl)) return item;
      return { ...item, thumbnailAvailability: "unverified", originalAvailability: "unverified" };
    });
  }
  const imageLinkValidation = {
    status: !imageValidationReport ? "MISSING" : !imageValidationValid ? "STALE_OR_MISMATCHED" : (imageValidationReport.failureCount === 0 && imageValidationReport.coverageComplete ? "PASS" : "FAIL"),
    checkedAt: imageValidationReport?.checkedAt || null,
    uniqueUrlCount: imageValidationReport?.uniqueUrlCount || imageValidationTargets.length,
    checkedUrlCount: imageValidationReport?.checkedUrlCount || 0,
    failureCount: imageValidationReport?.failureCount ?? null,
    statusCounts: imageValidationReport?.statusCounts || {},
    blockedHostCount: imageValidationReport?.blockedHosts?.length || 0,
    catalogFingerprint: imageValidationReport?.catalogFingerprint || null
  };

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
        availableCount: 0,
        thumbnailAvailableCount: 0,
        originalAvailableCount: 0,
        brokenCount: 0,
        blockedCount: 0,
        unverifiedCount: 0,
        firstItem: item,
        firstAvailableItem: null,
        sourceOnly: true,
        sourceLinkKind: null,
        sourceUrl: null,
        expectedPhotoCount: expectedPhotoCount(item),
        completeSet: false,
        previewOnly: false,
        completeness: "missing",
        collectionType: "old",
        hasOfficialUpdate: false,
        publishedAt: null,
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
      if (item.thumbnailAvailability === "available") {
        group.thumbnailAvailableCount++;
        if (!group.firstAvailableItem) group.firstAvailableItem = item;
      }
      if (item.originalAvailability === "available") group.originalAvailableCount++;
      if (item.thumbnailAvailability === "available" && item.originalAvailability === "available") group.availableCount++;
      if ([ "broken", "blocked", "wrong-content-type", "network-error", "unsupported-method" ].includes(item.thumbnailAvailability) ||
          [ "broken", "blocked", "wrong-content-type", "network-error", "unsupported-method" ].includes(item.originalAvailability)) group.brokenCount++;
      if (item.thumbnailAvailability === "blocked" || item.originalAvailability === "blocked") group.blockedCount++;
      if (item.thumbnailAvailability === "unverified" || item.originalAvailability === "unverified") group.unverifiedCount++;
      const pageFile = `pages/page-${String(page).padStart(5, "0")}.json`;
      if (!group.pageFiles.includes(pageFile)) group.pageFiles.push(pageFile);
    }
    if (item.publishedAt) {
      const publishedTime = Date.parse(item.publishedAt);
      const currentTime = group.publishedAt ? Date.parse(group.publishedAt) : NaN;
      if (Number.isFinite(publishedTime) && (!Number.isFinite(currentTime) || publishedTime > currentTime)) {
        group.publishedAt = new Date(publishedTime).toISOString().slice(0, 10);
      }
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

  const addedDates = buildAddedDateMap([...setGroups.values()], previousSetGroups, migrationDate, today, dateBaseline.dates);
  const groups = [...setGroups.values()].map(group => {
    const firstItem = group.firstAvailableItem || group.firstItem;
    let completeness;
    if (group.count === 0) completeness = firstItem?.thumbnailAvailability === "available" ? "preview" : "missing";
    else if (!imageValidationValid || group.unverifiedCount > 0) completeness = group.availableCount > 0 ? "partial" : "unverified";
    else if (group.availableCount === 0) completeness = "unavailable";
    else if (group.expectedPhotoCount && group.availableCount >= group.expectedPhotoCount && group.brokenCount === 0) completeness = "complete";
    else if (group.previewOnly) completeness = "preview";
    else if (group.brokenCount > 0 || (group.expectedPhotoCount && group.availableCount < group.expectedPhotoCount)) completeness = "partial";
    else completeness = "available";
    const { firstAvailableItem, ...rest } = group;
    return { ...rest, firstItem, addedAt: addedDates.get(group.key), completeness, searchText: group.searchText.toLocaleLowerCase("nl-NL") };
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
    sourceReplacementCount,
    supersededSourceRecordCount,
    duplicatePhotoRecordCount,
    pageFiles,
    imageLinkValidation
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
    sourceReplacementCount,
    supersededSourceRecordCount,
    duplicatePhotoRecordCount,
    imageLinkValidation
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await buildCatalog({
    publicFullsetsFile: path.join(ROOT, "data/public-fullsets.json"),
    sourceReplacementsFile: path.join(ROOT, "data/source-replacements.json"),
    imageValidationFile: path.join(ROOT, "data/image-link-validation.json")
  });
  console.log(JSON.stringify({
    itemCount: result.writtenItems,
    pageCount: result.pageCount,
    addedOfficialItems: result.addedOfficialItems,
    addedFullViperGirlsItems: result.addedFullViperGirlsItems,
    addedPublicFullsetItems: result.addedPublicFullsetItems,
    sourceReplacementCount: result.sourceReplacementCount,
    supersededSourceRecordCount: result.supersededSourceRecordCount,
    duplicatePhotoRecordCount: result.duplicatePhotoRecordCount,
    modelCount: result.manifest.modelCount,
    setCount: result.manifest.setCount,
    imageLinkValidation: result.imageLinkValidation
  }, null, 2));
}
