import fs from "node:fs/promises";
import path from "node:path";
import { normalizeModelName, normalizeSetName } from "../src/set-identity.js";

const beforePath = process.argv[2] || "data/baseline-set-index.json";
const afterPath = process.argv[3] || "public/data/set-index.json";
const outputPath = process.argv[4] || "data/collection-expansion-report.json";
const rawPath = "data/catalog.json";

const read = async file => JSON.parse(await fs.readFile(file, "utf8"));
const [before, after, raw] = await Promise.all([read(beforePath), read(afterPath), read(rawPath)]);
const aggregate = groups => {
  const map = new Map();
  for (const group of groups || []) {
    const model = normalizeModelName(group.model);
    const set = normalizeSetName(group.set);
    if (!model || !set) continue;
    const key = JSON.stringify([model, set]);
    const entry = map.get(key) || { key, model: group.model, set: group.set, count: 0, sourceGroups: 0 };
    entry.count += Number(group.count || 0);
    entry.sourceGroups++;
    map.set(key, entry);
  }
  return map;
};
const beforeGroups = aggregate(before.groups);
const afterGroups = aggregate(after.groups);
const beforeGroupCount = Number(before.normalizedGroupCount ?? beforeGroups.size);
const beforeModels = new Set((before.models || []).map(normalizeModelName));
const afterModels = new Set((after.models || []).map(normalizeModelName));
const beforeOnePhoto = Array.isArray(before.onePhotoSets)
  ? before.onePhotoSets.map(group => {
      const model = normalizeModelName(group.model);
      const set = normalizeSetName(group.set);
      return { key: JSON.stringify([model, set]), model: group.model, set: group.set, count: Number(group.count || 1) };
    }).filter(group => group.key && group.count === 1)
  : [...beforeGroups.values()].filter(group => group.count === 1);
const expandedOnePhoto = beforeOnePhoto.filter(group => (afterGroups.get(group.key)?.count || 0) > 1);
const afterOnePhoto = [...afterGroups.values()].filter(group => group.count === 1);
const newGroups = before.groups ? [...afterGroups.values()].filter(group => !beforeGroups.has(group.key) && group.count > 0) : [];
const newModels = [...afterModels].filter(model => !beforeModels.has(model));
const beforePhotoCount = Number(before.photoCount ?? [...beforeGroups.values()].reduce((sum, group) => sum + group.count, 0));
const afterPhotoCount = [...afterGroups.values()].reduce((sum, group) => sum + group.count, 0);
const sourceItemsById = Object.fromEntries(
  ["vipergirls-new-threads", "vipergirls-tokyodoll-legacy"].map(sourceId => [
    sourceId,
    raw.items.filter(item => item.sourceId === sourceId).length
  ])
);
const report = {
  schemaVersion: 1,
  baseline: { rawGroups: Number(before.rawGroups ?? (before.groups || []).length), groups: beforeGroupCount, models: beforeModels.size, photoCount: beforePhotoCount, onePhotoSets: beforeOnePhoto.length },
  current: { rawGroups: (after.groups || []).length, groups: afterGroups.size, models: afterModels.size, photoCount: afterPhotoCount, onePhotoSets: afterOnePhoto.length },
  expandedOnePhotoSetCount: expandedOnePhoto.length,
  expandedOnePhotoSets: expandedOnePhoto.map(group => ({
    model: group.model, set: group.set, beforePhotoCount: 1, afterPhotoCount: afterGroups.get(group.key).count
  })),
  newSetGroupCount: newGroups.length,
  newSetGroups: newGroups.map(group => ({ model: group.model, set: group.set, photoCount: group.count })),
  newModelCount: newModels.length,
  newModels,
  addedPhotoCount: afterPhotoCount - beforePhotoCount,
  threadItemsBySource: sourceItemsById,
  threadItemsTotal: Object.values(sourceItemsById).reduce((sum, count) => sum + count, 0)
};

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ baseline: report.baseline, current: report.current, expandedOnePhotoSetCount: report.expandedOnePhotoSetCount, newSetGroupCount: report.newSetGroupCount, newModelCount: report.newModelCount, addedPhotoCount: report.addedPhotoCount, threadItemsBySource: report.threadItemsBySource, threadItemsTotal: report.threadItemsTotal }, null, 2));

if (beforeGroupCount !== 613 || afterGroups.size < beforeGroupCount + 1 ||
    report.threadItemsTotal < 13000 ||
    expandedOnePhoto.length < 55 || report.addedPhotoCount < 13000) {
  throw new Error("Collection expansion did not meet the minimum one-photo expansion and catalog growth requirements.");
}
