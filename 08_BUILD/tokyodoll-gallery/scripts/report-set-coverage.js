import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const index = JSON.parse(await fs.readFile(path.join(ROOT, "public/data/set-index.json"), "utf8"));
const groups = index.groups || [];
const singleRecordGroups = groups.filter(group => Number(group.count) === 1);
const withRemoteThumbnail = group => Boolean(group.firstItem?.thumbnailUrl);
const officialGroups = groups.filter(group => group.sourceLinkKind === "official-source-link");
const viperGroups = groups.filter(group => group.sourceLinkKind === "source-post-link");
const officialSingleRecordGroups = officialGroups.filter(group => Number(group.count) === 1);
const summary = {
  totalGroups: groups.length,
  totalIndexedRecords: groups.reduce((sum, group) => sum + Number(group.count || 0), 0),
  singleRecordGroups: singleRecordGroups.length,
  singleRecordGroupsWithThumbnailReference: singleRecordGroups.filter(withRemoteThumbnail).length,
  officialGroups: officialGroups.length,
  officialRecords: officialGroups.reduce((sum, group) => sum + Number(group.count || 0), 0),
  officialSingleRecordGroups: officialSingleRecordGroups.length,
  officialSingleRecordGroupsWithThumbnailReference: officialSingleRecordGroups.filter(withRemoteThumbnail).length,
  viperGirlsGroups: viperGroups.length,
  unclassifiedCount: index.unclassifiedCount,
  singleRecordExamples: singleRecordGroups.slice(0, 25).map(group => ({
    model: group.model,
    set: group.set,
    sourceLinkKind: group.sourceLinkKind || "archive",
    hasRemoteThumbnailReference: withRemoteThumbnail(group)
  }))
};
console.log(JSON.stringify(summary, null, 2));
