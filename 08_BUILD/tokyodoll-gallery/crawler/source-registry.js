import fs from "node:fs/promises";
import path from "node:path";

const VALID_ID = /^[a-z0-9][a-z0-9-]{1,63}$/;

export function validateSourceRegistry(registry) {
  if (!registry || registry.schemaVersion !== 1 || !Array.isArray(registry.sources)) {
    throw new Error("Invalid source registry schema.");
  }
  const ids = new Set();
  for (const source of registry.sources) {
    if (!VALID_ID.test(source.id || "")) throw new Error("Invalid source id.");
    if (ids.has(source.id)) throw new Error("Duplicate source id: " + source.id);
    ids.add(source.id);
    let origin;
    try { origin = new URL(source.origin); } catch { throw new Error("Invalid source origin: " + source.id); }
    if (origin.protocol !== "https:" || origin.hostname.toLowerCase() !== String(source.host || "").toLowerCase()) {
      throw new Error("Source origin/host mismatch: " + source.id);
    }
  }
  return true;
}

// Public-link indexing and external embedding are evaluated separately.
// A separate written permission letter is not a universal admission gate.
// Explicit user approval, source rules, robots behavior and public access are
// recorded independently; user assumptions are never labelled as verification.
function validHttpsUrl(value, host) { try { const url = new URL(value); return url.protocol === "https:" && url.hostname.toLowerCase() === String(host || "").toLowerCase(); } catch { return false; } }
function validRobotsUrl(value, host) { try { const url = new URL(value); return validHttpsUrl(value, host) && url.pathname.replace(/\/$/, "") === "/robots.txt"; } catch { return false; } }
function validReviewDate(value, maxAgeDays = 365) { const time = Date.parse(value); return typeof value === "string" && !Number.isNaN(time) && time <= Date.now() + 300000 && Date.now() - time <= maxAgeDays * 86400000; }

export function sourceApproval(source) {
  if (!source) return { approved: false, reasons: ["Source is not registered."] };
  const reasons = [];
  if (source.enabled !== true) reasons.push("Source is disabled.");
  if (source.status !== "approved") reasons.push("Source status is not approved.");
  const userAgeAssumption = source.ageVerification === "user-assumed" && source.userApproved === true && validReviewDate(source.userApprovedAt, 3650) && typeof source.userApprovalScope === "string" && /TokyoDoll/i.test(source.userApprovalScope) && /18\+/i.test(source.userApprovalScope);
  if (source.ageVerification !== "verified" && !userAgeAssumption) reasons.push("Adult provenance is neither verified nor covered by an explicit user-approved assumption.");
  if (source.termsReview !== "reviewed") reasons.push("Source terms have not been reviewed.");
  else if (!validHttpsUrl(source.termsEvidenceUrl, source.host) || !validReviewDate(source.termsReviewedAt) || typeof source.termsReviewer !== "string" || source.termsReviewer.trim().length < 2) reasons.push("Source terms review lacks a dated, attributed HTTPS evidence record.");
  if (source.indexingPolicy !== "allowed") reasons.push("Public metadata/link indexing is not confirmed as allowed.");
  const robotsNotFound = source.robotsPolicy === "not-found" && [404, 410].includes(Number(source.robotsHttpStatus));
  if (source.robotsPolicy !== "allow" && !robotsNotFound) reasons.push("Robots policy has not been confirmed to allow crawling.");
  else if (!validRobotsUrl(source.robotsEvidenceUrl, source.host) || !validReviewDate(source.robotsCheckedAt, 7)) reasons.push("Robots policy lacks a dated HTTPS evidence record.");
  if (source.embedPolicy !== "allowed") reasons.push("External embedding/hotlinking is not confirmed as allowed.");
  else if (!validHttpsUrl(source.embedEvidenceUrl, source.host) || !validReviewDate(source.embedReviewedAt)) reasons.push("Embedding policy lacks a dated HTTPS evidence record.");
  if (source.targetPostId && (!/^\d+$/.test(String(source.targetPostId)) || !source.targetModel || !source.targetSet)) reasons.push("Post-scoped source requires a numeric post ID and exact model/set identity.");
  if (source.accessMode !== "public-no-bypass") reasons.push("Source is not confirmed publicly accessible without bypass.");
  return { approved: reasons.length === 0, reasons };
}

export function getApprovedSource(registry, id) {
  validateSourceRegistry(registry);
  const source = registry.sources.find(entry => entry.id === id);
  const result = sourceApproval(source);
  if (!result.approved) {
    throw new Error("Source blocked by fail-closed policy: " + result.reasons.join(" "));
  }
  return source;
}

export async function readSourceRegistry(file = path.join("crawler", "source-registry.json")) {
  const registry = JSON.parse(await fs.readFile(file, "utf8"));
  validateSourceRegistry(registry);
  return registry;
}
