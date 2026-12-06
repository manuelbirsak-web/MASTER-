import fs from "node:fs/promises";
import path from "node:path";

const beforePath = process.argv[2] || "data/baseline-set-index.json";
const afterPath = process.argv[3] || "public/data/set-index.json";
const outputPath = process.argv[4] || "data/collection-expansion-report.json";
const rawPath = "data/catalog.json";

const read = async file => JSON.parse(await fs.readFile(file, "utf8"));
const [before, after, raw] = await Promise.all([read(beforePath), read(afterPath), read(rawPath)]);
const beforeGroups = new Map((before.groups || []).map(group => [group.key, group]));
const afterGroups = new Map((after.groups || []).map(group => [group.key, group]));
const beforeModels = new Set(before.models || []);
const afterModels = new Set(after.models || []);

const beforeOnePhoto = [...beforeGroups.values()].filter(group => group.count === 1);
const expandedOnePhoto = beforeOnePhoto.filter(group => (afterGroups.get(group.key)?.count || 0) > 1);
const afterOnePhoto = [...afterGroups.values()].filter(group => group.count === 1);
const newGroups = [...afterGroups.values()].filter(group => !beforeGroups.has(group.key));
const newModels = [...afterModels].filter(model => !beforeModels.has(model));
const beforePhotoCount = [...beforeGroups.values()].reduce((sum, group) => sum + (group.count || 0), 0);
const afterPhotoCount = [...afterGroups.values()].reduce((sum, group) => sum + (group.count || 0), 0);
const sourceItemsById = Object.fromEntries(
  ["vipergirls-new-threads", "vipergirls-tokyodoll-legacy"].map(sourceId => [
    sourceId,
    raw.items.filter(item => item.sourceId === sourceId).length
  ])
);
const report = {
  schemaVersion: 1,
  baseline: { groups: beforeGroups.size, models: beforeModels.size, photoCount: beforePhotoCount, onePhotoSets: beforeOnePhoto.length },
  current: { groups: afterGroups.size, models: afterModels.size, photoCount: afterPhotoCount, onePhotoSets: afterOnePhoto.length },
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
console.log(JSON.stringify(report, null, 2));

if (beforeGroups.size !== 617 || afterGroups.size < beforeGroups.size + 5 ||
    newModels.length < 4 || report.threadItemsTotal < 19000 ||
    expandedOnePhoto.length < 1 || report.addedPhotoCount < 19000) {
  throw new Error("Collection expansion did not meet the minimum one-photo expansion and catalog growth requirements.");
}
