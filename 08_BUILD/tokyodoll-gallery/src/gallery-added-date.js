function isValidIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function buildAddedDateMap(groups, previousGroups, fallbackDate, today, baselineDates = {}) {
  if (!isValidIsoDate(fallbackDate) || !isValidIsoDate(today)) {
    throw new Error("Added-date baselines must be valid ISO calendar dates.");
  }
  const previous = new Map((Array.isArray(previousGroups) ? previousGroups : [])
    .filter(group => group && typeof group.key === "string")
    .map(group => [group.key, group.addedAt]));
  const result = new Map();
  for (const group of groups) {
    if (!group || typeof group.key !== "string" || !group.key) {
      throw new Error("Every gallery set must have a stable key before assigning its added date.");
    }
    const previousDate = previous.get(group.key);
    const baselineDate = baselineDates?.[group.key];
    result.set(group.key, isValidIsoDate(previousDate)
      ? previousDate
      : isValidIsoDate(baselineDate)
        ? baselineDate
        : previous.has(group.key) ? fallbackDate : today);
  }
  return result;
}

export function getAddedDateOptions(groups) {
  return [...new Set((Array.isArray(groups) ? groups : [])
    .map(group => group?.addedAt)
    .filter(isValidIsoDate))]
    .sort((a, b) => b.localeCompare(a));
}

export function filterGroupsByAddedDate(groups, addedDate = "all", sortOrder = "newest") {
  const filtered = (Array.isArray(groups) ? groups : [])
    .filter(group => addedDate === "all" || group?.addedAt === addedDate)
    .slice();
  return filtered.sort((a, b) => {
    const left = isValidIsoDate(a?.addedAt) ? a.addedAt : "";
    const right = isValidIsoDate(b?.addedAt) ? b.addedAt : "";
    const comparison = left.localeCompare(right);
    return sortOrder === "oldest" ? comparison : -comparison;
  });
}
