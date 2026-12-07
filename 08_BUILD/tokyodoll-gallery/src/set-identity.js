export function cleanModelName(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/^\s*\(\d{2}-\d{2}-\d{4}\)\s*/, "")
    .replace(/^\s*\d{4}-\d{2}-\d{2}\s*/, "")
    .replace(/^\s*\d{2}-\d{2}-\d{4}\s*/, "")
    .replace(/^\s*Originally Posted by [^\s]+\s+/i, "")
    .replace(/^\s*TokyoDoll(?:\.?tv)?\s*-?\s*/i, "")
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
  const thumbnailUrl = String(item?.thumbnailUrl ?? "");
  const originalUrl = String(item?.originalUrl ?? "");
  const forumUiAsset = /\/viewpost-(?:right|left)\.png(?:[?#]|$)/i.test(thumbnailUrl) ||
    /\/showthread\.php(?:[?#]|$)/i.test(originalUrl);
  return Boolean(
    thumbnailUrl &&
    originalUrl &&
    !forumUiAsset &&
    ["direct-image", "image-viewer"].includes(item.originalKind)
  );
}

export function expectedPhotoCount(item) {
  const explicit = Number(item?.expectedPhotoCount);
  if (Number.isInteger(explicit) && explicit > 0) return explicit;
  const text = [item?.label, item?.title, item?.description].filter(Boolean).join(" ");
  const match = text.match(/\bx\s*(\d{1,4})\b/i);
  return match ? Number(match[1]) : null;
}
