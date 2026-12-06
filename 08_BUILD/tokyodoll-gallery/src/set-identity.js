export function cleanModelName(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/^\s*\(\d{2}-\d{2}-\d{4}\)\s*/, "")
    .replace(/^\s*TokyoDoll\.tv\s*-\s*/i, "")
    .replace(/^\s*TokyoDoll\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeModelName(value) {
  return cleanModelName(value).toLocaleLowerCase("nl-NL");
}

export function normalizeSetName(value) {
  return String(value ?? "").normalize("NFKC").replace(/\s+/g, " ").trim().toLocaleUpperCase("nl-NL");
}

export function setIdentityKey(item) {
  const model = normalizeModelName(item?.model);
  const set = normalizeSetName(item?.set);
  return model && set ? JSON.stringify([model, set]) : null;
}

export function isPhotoItem(item) {
  return Boolean(
    item?.thumbnailUrl &&
    item?.originalUrl &&
    ["direct-image", "image-viewer"].includes(item.originalKind)
  );
}
