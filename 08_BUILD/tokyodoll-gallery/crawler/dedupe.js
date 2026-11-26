import crypto from "node:crypto";

function clean(value) {
  return String(value || "").normalize("NFKC").toLocaleLowerCase("en-US").replace(/\\s+/g, " ").trim();
}

export function normalizeImageUrl(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    url.hash = "";
    url.hostname = url.hostname.toLowerCase();
    url.pathname = url.pathname.replace(/\\/{2,}/g, "/");
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_.+|fbclid|gclid|ref|source)$/i.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    return url.href;
  } catch { return null; }
}

export function exactImageKey(item) {
  const normalized = normalizeImageUrl(item?.originalUrl);
  return normalized ? crypto.createHash("sha256").update(normalized).digest("hex") : null;
}

// Cross-source set matching is intentionally conservative: model, set, date,
// count and the sorted filename signature must all match. A candidate is not
// auto-merged if any identity field is missing.
export function setFingerprint(set) {
  const model = clean(set?.model);
  const setName = clean(set?.set);
  const releaseDate = clean(set?.releaseDate);
  const count = Number(set?.photoCount);
  const filenames = Array.isArray(set?.filenames)
    ? [...new Set(set.filenames.map(clean).filter(Boolean))].sort()
    : [];
  if (!model || !setName || !/^\\d{4}-\\d{2}-\\d{2}$/.test(releaseDate) ||
      !Number.isInteger(count) || count < 1 || filenames.length !== count) return null;
  const payload = JSON.stringify([model, setName, releaseDate, count, filenames]);
  return crypto.createHash("sha256").update(payload).digest("hex");
}

export function compareSetIdentity(left, right) {
  const leftKey = setFingerprint(left);
  const rightKey = setFingerprint(right);
  if (!leftKey || !rightKey) return { duplicate: false, confidence: "insufficient-evidence", autoMerge: false };
  const same = leftKey === rightKey;
  return { duplicate: same, confidence: same ? "exact-metadata-fingerprint" : "different", autoMerge: same };
}
