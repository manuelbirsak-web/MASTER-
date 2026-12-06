import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = path.join(root, "data/catalog.json");
const approvalsPath = path.join(root, "data/review-approvals.json");
const reportPath = path.join(root, "data/dedupe-report.json");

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

function quality(item) {
  return [
    Boolean(item.model), Boolean(item.set), Boolean(item.thumbnailUrl),
    Boolean(item.sourcePost), Boolean(item.postId), Boolean(item.originalUrl),
    item.originalKind === "direct-image"
  ].filter(Boolean).length;
}

const raw = JSON.parse(await fs.readFile(catalogPath, "utf8"));
if (!raw || !Array.isArray(raw.items) || raw.items.length === 0) {
  throw new Error("Canonical catalog missing or empty; no changes made.");
}

const reviewQueueIds = new Set(raw.items
  .filter(item => !item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review")
  .map(item => item.id).filter(Boolean));
let recoveredModelSetCount = 0;
const normalizedItems = raw.items.map(item => {
  if (item.model && item.set) return item;
  const inferred = inferModelSet(item.label);
  if (!inferred) return item;
  const modelConflict = Boolean(item.model && item.model !== inferred.model);
  const setConflict = Boolean(item.set && String(item.set).toUpperCase() !== inferred.set);
  if (modelConflict || setConflict) {
    return {
      ...item,
      metadataConflict: true,
      classificationConflict: { existingModel: item.model || null, inferredModel: inferred.model, existingSet: item.set || null, inferredSet: inferred.set },
      extractionStatus: "needs-review"
    };
  }
  recoveredModelSetCount++;
  return {
    ...item,
    model: item.model || inferred.model,
    set: item.set || inferred.set,
    extractionStatus: item.metadataConflict ? "needs-review" : (item.extractionStatus === "needs-review" ? "parsed" : item.extractionStatus),
    classificationMethod: "source-label-v2"
  };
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

const approvals = kept
  .filter(item => item.id && reviewQueueIds.has(item.id) && item.model && item.set && !item.metadataConflict && item.extractionStatus !== "needs-review")
  .map(item => item.id);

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
  unresolvedMissingModelOrSetCount: kept.filter(item => !item.model || !item.set).length,
  missingModelCount: kept.filter(item => !item.model).length,
  missingSetCount: kept.filter(item => !item.set).length,
  unparsedReviewQueueSamples: kept.filter(item => !item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review").slice(0, 30).map(item => ({ id: item.id || null, label: item.label || null, model: item.model || null, set: item.set || null, sourcePage: item.sourcePage || null, sourcePost: item.sourcePost || null })),
  reviewQueueSamples: kept.filter(item => !item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review").slice(0, 30).map(item => ({ id: item.id || null, label: item.label || null, model: item.model || null, set: item.set || null, originalKind: item.originalKind || null, originalUrl: item.originalUrl || null, thumbnailUrl: item.thumbnailUrl || null, sourcePage: item.sourcePage || null, sourcePost: item.sourcePost || null, postId: item.postId || null, extractionStatus: item.extractionStatus || null, metadataConflict: Boolean(item.metadataConflict) })),
  duplicateDecisions: duplicates,
  ambiguousCollisions: ambiguous
};

await fs.writeFile(catalogPath, JSON.stringify(updated, null, 2) + "\n", "utf8");
await fs.writeFile(approvalsPath, JSON.stringify({ schemaVersion: 1, approvedIds: approvals }, null, 2) + "\n", "utf8");
await fs.writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
console.log(JSON.stringify({
  sourceItemCount: report.sourceItemCount,
  retainedItemCount: report.retainedItemCount,
  exactDuplicateCount: report.exactDuplicateCount,
  ambiguousSameUrlCount: report.ambiguousSameUrlCount,
  reviewApprovalCount: report.reviewApprovalCount,
  unresolvedMissingModelOrSetCount: report.unresolvedMissingModelOrSetCount
}, null, 2));
