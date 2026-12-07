import { createHash } from "node:crypto";
import { isPhotoItem } from "../src/set-identity.js";

export const IMAGE_LINK_STATUS = Object.freeze({
  UNVERIFIED: 0,
  AVAILABLE: 1,
  BROKEN: 2,
  BLOCKED: 3,
  WRONG_CONTENT_TYPE: 4,
  NETWORK_ERROR: 5,
  UNSUPPORTED_METHOD: 6
});

const STATUS_NAMES = Object.freeze([
  "unverified",
  "available",
  "broken",
  "blocked",
  "wrong-content-type",
  "network-error",
  "unsupported-method"
]);

export function statusName(code) {
  return STATUS_NAMES[Number(code)] || "unverified";
}

export function normalizeImageUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

export function collectImageUrlTargets(items) {
  const byUrl = new Map();
  for (const item of items || []) {
    const photo = isPhotoItem(item);
    const officialPreview = item?.catalogKind === "official-source-link" && item.thumbnailUrl && item.originalUrl;
    if (!photo && !officialPreview) continue;
    const setKey = String(item.model || "") + "|" + String(item.set || "");
    const add = (value, role) => {
      if (!value) throw new Error("Image record is missing a required " + role + " URL: " + String(item.id || ""));
      const url = normalizeImageUrl(value);
      if (!url) throw new Error("Image record contains an invalid " + role + " URL: " + String(item.id || ""));
      let target = byUrl.get(url);
      if (!target) {
        target = {
          url,
          host: new URL(url).hostname.toLowerCase(),
          roles: [],
          affectedSets: [],
          exampleItemIds: []
        };
        byUrl.set(url, target);
      }
      if (!target.roles.includes(role)) target.roles.push(role);
      if (setKey && !target.affectedSets.includes(setKey)) target.affectedSets.push(setKey);
      if (item.id && target.exampleItemIds.length < 3 && !target.exampleItemIds.includes(item.id)) {
        target.exampleItemIds.push(item.id);
      }
    };
    add(item.thumbnailUrl, "thumbnail");
    const originalRole = photo
      ? (item.originalKind === "direct-image" ? "original-direct" : "original-viewer")
      : "source-page";
    add(item.originalUrl, originalRole);
  }
  return [...byUrl.values()].sort((a, b) => a.url.localeCompare(b.url));
}

export function fingerprintTargets(targets) {
  const urls = targets.map(target => target.url).sort();
  return createHash("sha256").update(urls.join("\n"), "utf8").digest("hex");
}

export function decodeStatusBitmap(report) {
  try {
    return Buffer.from(String(report?.statusBitmap || ""), "base64");
  } catch {
    return Buffer.alloc(0);
  }
}

export function validationReportMatches(report, targets) {
  if (!report || report.schemaVersion !== 1 || report.kind !== "image-link-validation") return false;
  const bitmap = decodeStatusBitmap(report);
  const checked = [...bitmap].filter(code => code > IMAGE_LINK_STATUS.UNVERIFIED).length;
  return report.catalogFingerprint === fingerprintTargets(targets) &&
    report.uniqueUrlCount === targets.length &&
    report.checkedUrlCount === checked &&
    report.coverageComplete === (checked === targets.length) &&
    bitmap.length === targets.length &&
    [...bitmap].every(code => code >= IMAGE_LINK_STATUS.UNVERIFIED && code <= IMAGE_LINK_STATUS.UNSUPPORTED_METHOD);
}

export function buildStatusMap(report, targets) {
  if (!validationReportMatches(report, targets)) return new Map();
  const bitmap = decodeStatusBitmap(report);
  return new Map(targets.map((target, index) => [target.url, bitmap[index]]));
}
