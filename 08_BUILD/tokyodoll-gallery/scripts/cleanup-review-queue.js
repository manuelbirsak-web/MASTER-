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

const byUrl = new Map();
const kept = [];
const duplicates = [];
const ambiguous = [];
for (const item of raw.items) {
  const key = normalizeUrl(item.originalUrl);
  if (!key) { kept.push(item); continue; }
  const previousIndex = byUrl.get(key);
  if (previousIndex === undefined) {
    byUrl.set(key, kept.length);
    kept.push(item);
    continue;
  }
  const previous = kept[previousIndex];
  const sameClassification = (previous.model || "") === (item.model || "") &&
    (previous.set || "") === (item.set || "") &&
    (previous.catalogKind || "") === (item.catalogKind || "");
  if (!sameClassification) {
    ambiguous.push({
      originalUrl: key,
      keptId: previous.id || null,
      candidateId: item.id || null,
      keptModel: previous.model || null,
      keptSet: previous.set || null,
      candidateModel: item.model || null,
      candidateSet: item.set || null
    });
    kept.push(item);
    continue;
  }
  const current = kept[previousIndex];
  if (quality(item) > quality(current)) {
    kept[previousIndex] = item;
    duplicates.push({ removedId: current.id || null, retainedId: item.id || null, originalUrl: key });
  } else {
    duplicates.push({ removedId: item.id || null, retainedId: current.id || null, originalUrl: key });
  }
}

const approvals = kept
  .filter(item => item.id && item.model && item.set)
  .filter(item => !item.metadataConflict || item.model && item.set)
  .filter(item => item.extractionStatus !== "needs-review" || item.model && item.set)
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
  unresolvedMissingModelOrSetCount: kept.filter(item => !item.model || !item.set).length,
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
