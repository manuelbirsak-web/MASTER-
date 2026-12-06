import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isTokyoDollSourceTitle, parseSourceTitle } from "../crawler/source-metadata-parser.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = path.join(root, "data/catalog.json");
const approvalsPath = path.join(root, "data/review-approvals.json");
const reportPath = path.join(root, "data/dedupe-report.json");
const sourceMetadataPaths = [
  "source-post-metadata-01-10.json",
  "source-post-metadata-11-20.json",
  "source-post-metadata-21-30.json",
  "source-post-metadata-31-39.json"
].map(name => path.join(root, "data", name));

function normalizeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    url.hash = "";
    return url.href;
  } catch { return null; }
}

function inferModelSet(label) {
  const cleaned = String(label || "").replace(/^TokyoDoll\s*/i, "").replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^(.+?)\s*(?:-\s*|\s+)(?:VIP\s+)?Set\s+([A-Za-z0-9-]+)(?:\s+\d+)?(?:\s+-\s+x\d+)?$/i);
  if (!match) return null;
  return { model: match[1].trim(), set: match[2].trim().toUpperCase() };
}

function inferModelOnly(label) {
  const cleaned = String(label || "").replace(/^TokyoDoll\s*/i, "").replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^(.+?)\s+-\s+\d+\s+images$/i);
  return match ? match[1].trim() : null;
}

function quality(item) {
  return [
    Boolean(item.model), Boolean(item.set), Boolean(item.thumbnailUrl),
    Boolean(item.sourcePost), Boolean(item.postId), Boolean(item.originalUrl),
    item.originalKind === "direct-image"
  ].filter(Boolean).length;
}

const raw = JSON.parse(await fs.readFile(catalogPath, "utf8"));
let existingApprovedIds = new Set();
try {
  const existingApprovals = JSON.parse(await fs.readFile(approvalsPath, "utf8"));
  if (Array.isArray(existingApprovals.approvedIds)) existingApprovedIds = new Set(existingApprovals.approvedIds);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (!raw || !Array.isArray(raw.items) || raw.items.length === 0) {
  throw new Error("Canonical catalog missing or empty; no changes made.");
}
const sourcePostMetadata = new Map();
for (const metadataPath of sourceMetadataPaths) {
  const metadata = JSON.parse(await fs.readFile(metadataPath, "utf8"));
  if (!metadata?.metadataOnly || !Array.isArray(metadata.posts)) {
    throw new Error(`Invalid source metadata file: ${metadataPath}`);
  }
  for (const post of metadata.posts) {
    if (post.postId && post.title) sourcePostMetadata.set(String(post.postId), post);
  }
}

const reviewQueueIds = new Set(raw.items
  .filter(item => !item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review")
  .map(item => item.id).filter(Boolean));
let recoveredModelSetCount = 0;
let recoveredFromSourcePostCount = 0;
let recoveredFromLabelCount = 0;
let reclassifiedFromLabelCount = 0;
let modelOnlyClassifiedCount = 0;
let nonTargetSourcePostCount = 0;
let sourcePostMetadataMissingCount = 0;
const normalizedItems = raw.items.map(originalItem => {
  const sourcePost = originalItem.postId ? sourcePostMetadata.get(String(originalItem.postId)) : null;
  if (originalItem.postId && !sourcePost) sourcePostMetadataMissingCount++;

  const sourceMetadataTitle = sourcePost?.contentTitle || sourcePost?.title || "";
  const isTargetTitle = Boolean(sourcePost && isTokyoDollSourceTitle(sourceMetadataTitle));
  if (sourcePost && !isTargetTitle) {
    nonTargetSourcePostCount++;
    return {
      ...originalItem,
      sourcePostTitle: sourcePost.title,
      sourcePostContentTitle: sourcePost.contentTitle || null,
      sourceClassification: "non-target",
      sourceExclusionReason: "Source post is not part of the TokyoDoll collection",
      catalogKind: "non-tokyodoll-source",
      extractionStatus: "excluded",
      classificationMethod: "source-post-title-non-target-v1"
    };
  }

  let item = originalItem;
  if (item.sourceClassification === "non-target") {
    item = {
      ...item,
      sourceClassification: undefined,
      sourceExclusionReason: undefined,
      catalogKind: item.catalogKind === "non-tokyodoll-source" ? undefined : item.catalogKind,
      extractionStatus: undefined,
      classificationMethod: undefined
    };
  }

  const sourceInference = sourcePost ? parseSourceTitle(sourceMetadataTitle) : null;
  const normalizedLabel = String(item.label || "").replace(/^Re:\s*/i, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("en-US");
  const normalizedSourceTitle = String(sourceMetadataTitle || "").replace(/^Re:\s*/i, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("en-US");
  const normalizedPostTitle = String(sourcePost?.title || "").replace(/^Re:\s*/i, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("en-US");
  const sameSourceLabel = Boolean(sourcePost && normalizedLabel && (normalizedLabel === normalizedSourceTitle || normalizedLabel === normalizedPostTitle));
  const labelInference = inferModelSet(item.label);
  const inferred = sourceInference?.set ? sourceInference : labelInference;

  if (inferred?.set) {
    const modelConflict = Boolean(item.model && item.model !== inferred.model);
    const setConflict = Boolean(item.set && String(item.set).toUpperCase() !== String(inferred.set).toUpperCase());
    if (modelConflict || setConflict) {
      if (sourceInference?.set && sameSourceLabel) {
        reclassifiedFromLabelCount++;
        return {
          ...item,
          model: sourceInference.model,
          set: sourceInference.set,
          sourceClassification: "set",
          metadataConflict: false,
          classificationConflict: undefined,
          previousClassification: { model: item.model || null, set: item.set || null, method: item.classificationMethod || null },
          extractionStatus: "parsed",
          classificationMethod: "source-post-title-v2",
          sourcePostTitle: sourcePost.title
        };
      }
      return {
        ...item,
        metadataConflict: true,
        classificationConflict: { existingModel: item.model || null, inferredModel: inferred.model, existingSet: item.set || null, inferredSet: inferred.set, sourcePostTitle: sourcePost?.title || null },
        extractionStatus: "needs-review"
      };
    }

    if (!item.model || !item.set) recoveredModelSetCount++;
    if (sourceInference?.set) recoveredFromSourcePostCount++;
    else recoveredFromLabelCount++;
    return {
      ...item,
      model: item.model || inferred.model,
      set: item.set || inferred.set,
      sourceClassification: "set",
      extractionStatus: item.metadataConflict ? "needs-review" : "parsed",
      classificationMethod: sourceInference?.set ? "source-post-title-v1" : (item.classificationMethod || "source-label-v2"),
      sourcePostTitle: sourcePost?.title || item.sourcePostTitle || null,
      sourcePostContentTitle: sourcePost?.contentTitle || item.sourcePostContentTitle || null
    };
  }

  const modelOnly = sourceInference?.model || inferModelOnly(item.label);
  if (modelOnly) {
    if (item.model && item.model !== modelOnly) {
      return {
        ...item,
        metadataConflict: true,
        classificationConflict: { existingModel: item.model, inferredModel: modelOnly, existingSet: item.set || null, sourcePostTitle: sourcePost?.title || null },
        extractionStatus: "needs-review"
      };
    }
    modelOnlyClassifiedCount++;
    const collectionLabel = sourceMetadataTitle.match(/-\s*(\d+\s*(?:pics|images))\s*$/i)?.[1] || null;
    return {
      ...item,
      model: item.model || modelOnly,
      set: null,
      sourceClassification: "model-only-collection",
      sourceCollectionLabel: collectionLabel,
      extractionStatus: "classified-model-only",
      classificationMethod: sourceInference ? "source-post-title-model-only-v1" : "source-label-model-only-v1",
      sourcePostTitle: sourcePost?.title || item.sourcePostTitle || null,
      sourcePostContentTitle: sourcePost?.contentTitle || item.sourcePostContentTitle || null
    };
  }

  if (sourcePost && item.model && item.set) {
    return { ...item, sourceClassification: "set", sourcePostTitle: sourcePost.title };
  }
  return { ...item, sourcePostTitle: sourcePost?.title || item.sourcePostTitle || null };
});

const byOriginal = new Map();
const byThumbnail = new Map();
const kept = [];
const duplicates = [];
const ambiguous = [];
for (const item of normalizedItems) {
  const originalKey = normalizeUrl(item.originalUrl);
  const thumbnailKey = normalizeUrl(item.thumbnailUrl) && item.model && item.set
    ? [normalizeUrl(item.thumbnailUrl), item.model, item.set].join("|")
    : null;
  const previousIndex = (originalKey && byOriginal.get(originalKey)) ??
    (thumbnailKey && byThumbnail.get(thumbnailKey));
  if (previousIndex === undefined || previousIndex === null) {
    const index = kept.length;
    kept.push(item);
    if (originalKey) byOriginal.set(originalKey, index);
    if (thumbnailKey) byThumbnail.set(thumbnailKey, index);
    continue;
  }
  const previous = kept[previousIndex];
  const sameClassification = (previous.model || "") === (item.model || "") &&
    (previous.set || "") === (item.set || "") &&
    (previous.catalogKind || "") === (item.catalogKind || "");
  if (!sameClassification) {
    ambiguous.push({
      originalUrl: originalKey,
      thumbnailUrl: normalizeUrl(item.thumbnailUrl),
      keptId: previous.id || null,
      candidateId: item.id || null,
      keptModel: previous.model || null,
      keptSet: previous.set || null,
      candidateModel: item.model || null,
      candidateSet: item.set || null
    });
    const index = kept.length;
    kept.push(item);
    if (originalKey && !byOriginal.has(originalKey)) byOriginal.set(originalKey, index);
    if (thumbnailKey && !byThumbnail.has(thumbnailKey)) byThumbnail.set(thumbnailKey, index);
    continue;
  }
  const current = kept[previousIndex];
  const winner = quality(item) > quality(current) ? item : current;
  const removed = winner === item ? current : item;
  kept[previousIndex] = winner;
  if (originalKey) byOriginal.set(originalKey, previousIndex);
  if (thumbnailKey) byThumbnail.set(thumbnailKey, previousIndex);
  const previousThumbnail = normalizeUrl(current.thumbnailUrl);
  if (previousThumbnail && current.model && current.set) byThumbnail.set([previousThumbnail, current.model, current.set].join("|"), previousIndex);
  duplicates.push({
    removedId: removed.id || null,
    retainedId: winner.id || null,
    originalUrl: originalKey,
    thumbnailUrl: normalizeUrl(item.thumbnailUrl),
    matchType: originalKey && normalizeUrl(current.originalUrl) === originalKey ? "original-url" : "thumbnail-model-set"
  });
}

const activeTargetItems = kept.filter(item => item.sourceClassification !== "non-target");
const unresolvedItems = activeTargetItems.filter(item => item.sourceClassification !== "model-only-collection" && (!item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review"));
const unresolvedGroupsMap = new Map();
for (const item of unresolvedItems) {
  const key = JSON.stringify([item.label || "", item.sourcePost || ""]);
  const group = unresolvedGroupsMap.get(key) || { label: item.label || null, sourcePostTitle: item.sourcePostTitle || null, sourcePost: item.sourcePost || null, count: 0, model: item.model || null, set: item.set || null, sampleIds: [] };
  group.count++;
  if (group.sampleIds.length < 5 && item.id) group.sampleIds.push(item.id);
  unresolvedGroupsMap.set(key, group);
}
const unresolvedGroups = [...unresolvedGroupsMap.values()].sort((a,b) => b.count-a.count).slice(0,100);

const nonTargetGroupsMap = new Map();
for (const item of kept.filter(item => item.sourceClassification === "non-target")) {
  const key = JSON.stringify([item.sourcePostTitle || "", item.sourcePost || ""]);
  const group = nonTargetGroupsMap.get(key) || { sourcePostTitle: item.sourcePostTitle || null, sourcePost: item.sourcePost || null, count: 0, sampleIds: [] };
  group.count++;
  if (group.sampleIds.length < 5 && item.id) group.sampleIds.push(item.id);
  nonTargetGroupsMap.set(key, group);
}
const nonTargetGroups = [...nonTargetGroupsMap.values()].sort((a,b) => b.count-a.count);

const approvals = [...new Set(kept
  .filter(item => item.id && (reviewQueueIds.has(item.id) || existingApprovedIds.has(item.id) || item.classificationMethod === "source-label-v2" || item.sourceClassification === "set") && item.model && item.set && !item.metadataConflict && item.extractionStatus !== "needs-review" && item.sourceClassification !== "non-target")
  .map(item => item.id))];

const updated = { ...raw, items: kept, updatedAt: new Date().toISOString() };
const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  sourceItemCount: raw.items.length,
  retainedItemCount: kept.length,
  exactDuplicateCount: duplicates.length,
  ambiguousSameUrlCount: ambiguous.length,
  reviewApprovalCount: approvals.length,
  recoveredModelSetCount,
  modelOnlyClassifiedCount,
  modelOnlyCollectionCount: kept.filter(item => item.sourceClassification === "model-only-collection").length,
  excludedNonTargetItemCount: kept.filter(item => item.sourceClassification === "non-target").length,
  activeCatalogItemCount: activeTargetItems.length,
  recoveredFromSourcePostCount,
  recoveredFromLabelCount,
  reclassifiedFromLabelCount,
  classifiedModelSetCount: kept.filter(item => item.sourceClassification === "set").length,
  sourcePostMetadataCount: sourcePostMetadata.size,
  sourcePostMetadataMissingCount,
  nonTargetSourcePostCount,
  nonTargetGroups,
  unresolvedReviewCount: unresolvedItems.length,
  metadataConflictCount: kept.filter(item => item.metadataConflict).length,
  unresolvedGroups,
  unresolvedMissingModelOrSetCount: unresolvedItems.filter(item => !item.model || !item.set).length,
  missingModelCount: unresolvedItems.filter(item => !item.model).length,
  missingSetCount: unresolvedItems.filter(item => !item.set).length,
  unparsedReviewQueueSamples: unresolvedItems.slice(0, 30).map(item => ({ id: item.id || null, label: item.label || null, model: item.model || null, set: item.set || null, sourcePage: item.sourcePage || null, sourcePost: item.sourcePost || null })),
  reviewQueueSamples: unresolvedItems.slice(0, 30).map(item => ({ id: item.id || null, label: item.label || null, model: item.model || null, set: item.set || null, originalKind: item.originalKind || null, originalUrl: item.originalUrl || null, thumbnailUrl: item.thumbnailUrl || null, sourcePage: item.sourcePage || null, sourcePost: item.sourcePost || null, postId: item.postId || null, extractionStatus: item.extractionStatus || null, metadataConflict: Boolean(item.metadataConflict) })),
  duplicateDecisions: duplicates,
  ambiguousCollisions: ambiguous
};

await fs.writeFile(catalogPath, JSON.stringify(updated, null, 2) + "\n", "utf8");
await fs.writeFile(approvalsPath, JSON.stringify({ schemaVersion: 1, approvedIds: approvals }, null, 2) + "\n", "utf8");
await fs.writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
console.log(JSON.stringify({
  sourcePostMetadataCount: report.sourcePostMetadataCount,
  recoveredFromSourcePostCount: report.recoveredFromSourcePostCount,
  recoveredFromLabelCount: report.recoveredFromLabelCount,
  reclassifiedFromLabelCount: report.reclassifiedFromLabelCount,
  modelOnlyClassifiedCount: report.modelOnlyClassifiedCount,
  classifiedModelSetCount: report.classifiedModelSetCount,
  modelOnlyCollectionCount: report.modelOnlyCollectionCount,
  excludedNonTargetItemCount: report.excludedNonTargetItemCount,
  activeCatalogItemCount: report.activeCatalogItemCount,
  nonTargetSourcePostCount: report.nonTargetSourcePostCount,
  sourceItemCount: report.sourceItemCount,
  retainedItemCount: report.retainedItemCount,
  exactDuplicateCount: report.exactDuplicateCount,
  ambiguousSameUrlCount: report.ambiguousSameUrlCount,
  reviewApprovalCount: report.reviewApprovalCount,
  unresolvedMissingModelOrSetCount: report.unresolvedMissingModelOrSetCount
}, null, 2));
