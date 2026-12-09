import { setIdentityKey } from "./set-identity.js";

function isValidIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const unverifiedSnapshotDates = new Set(["2026-12-06", "2026-12-07"]);

function canonicalPreviousIdentity(group) {
  if (group?.model && group?.set) {
    let set = group.set;
    const title = group.firstItem?.sourcePostTitle || group.firstItem?.label || "";
    if (/\bVIP\s+Set\s+|\bSet\s+VIP\s+/i.test(title)) set = "VIP " + String(set).replace(/^VIP\s*/i, "");
    return setIdentityKey({ model: group.model, set });
  }
  try {
    const parsed = JSON.parse(group?.key);
    if (Array.isArray(parsed) && parsed.length >= 2) return setIdentityKey({ model: parsed[0], set: parsed[1] });
  } catch { /* non-JSON test or legacy keys keep their raw identity */ }
  return null;
}

export function buildAddedDateMap(groups, previousGroups, fallbackDate, today, baselineDates = {}) {
  if (!isValidIsoDate(fallbackDate) || !isValidIsoDate(today)) throw new Error("Added-date baselines must be valid ISO calendar dates.");

  const previous = new Map();
  const previousCanonical = new Map();
  const legacyToCanonical = new Map();
  for (const group of Array.isArray(previousGroups) ? previousGroups : []) {
    if (!group || typeof group.key !== "string") continue;
    previous.set(group.key, group.addedAt);
    const canonical = canonicalPreviousIdentity(group);
    if (!canonical) continue;
    legacyToCanonical.set(group.key, canonical);
    if (!previousCanonical.has(canonical)) previousCanonical.set(canonical, []);
    previousCanonical.get(canonical).push(group.addedAt);
  }

  const baselineCanonical = new Set();
  for (const legacyKey of Object.keys(baselineDates || {})) {
    let canonical = legacyToCanonical.get(legacyKey);
    if (!canonical) {
      try {
        const parsed = JSON.parse(legacyKey);
        if (Array.isArray(parsed) && parsed.length >= 2) canonical = setIdentityKey({ model: parsed[0], set: parsed[1] });
      } catch { /* keep non-JSON baseline keys on the raw path */ }
    }
    if (canonical) baselineCanonical.add(canonical);
  }

  const result = new Map();
  for (const group of groups) {
    if (!group || typeof group.key !== "string" || !group.key) throw new Error("Every gallery set must have a stable key before assigning its added date.");
    const isKnownLegacySet = Object.prototype.hasOwnProperty.call(baselineDates || {}, group.key) || baselineCanonical.has(group.key);
    if (isKnownLegacySet) {
      result.set(group.key, null);
      continue;
    }

    if (previous.has(group.key)) {
      const previousDate = previous.get(group.key);
      result.set(group.key, isValidIsoDate(previousDate) && !unverifiedSnapshotDates.has(previousDate) ? previousDate : null);
      continue;
    }

    const priorDates = previousCanonical.get(group.key);
    if (priorDates) {
      const verified = priorDates.filter(date => isValidIsoDate(date) && !unverifiedSnapshotDates.has(date)).sort();
      result.set(group.key, verified[0] || null);
    } else {
      result.set(group.key, today);
    }
  }
  return result;
}

export function getAddedDateOptions(groups) {
  const dates = [...new Set((Array.isArray(groups) ? groups : []).map(group => group?.addedAt).filter(isValidIsoDate))].sort((a,b) => b.localeCompare(a));
  const hasUnknown = (Array.isArray(groups) ? groups : []).some(group => !isValidIsoDate(group?.addedAt));
  return [...(hasUnknown ? ["unknown"] : []), ...dates];
}

export function filterGroupsByAddedDate(groups, addedDate = "all", sortOrder = "newest") {
  return (Array.isArray(groups) ? groups : [])
    .filter(group => addedDate === "all" || (addedDate === "unknown" ? !isValidIsoDate(group?.addedAt) : group?.addedAt === addedDate))
    .slice()
    .sort((a,b) => {
      const left = isValidIsoDate(a?.addedAt) ? a.addedAt : "";
      const right = isValidIsoDate(b?.addedAt) ? b.addedAt : "";
      const comparison = left.localeCompare(right);
      return sortOrder === "oldest" ? comparison : -comparison;
    });
}