export function collectionTypeFor(item) {
  return item?.catalogKind === "official-source-link" && item?.sourceId === "tokyodoll-official-updates"
    ? "new"
    : "old";
}
