const ISO_DATE = /^\\d{4}-\\d{2}-\\d{2}$/;

export function buildAddedDateMap(groups, previousGroups, fallbackDate, today) {
  if (!ISO_DATE.test(fallbackDate || "") || !ISO_DATE.test(today || "")) {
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
    const existed = previous.has(group.key);
    const previousDate = previous.get(group.key);
    result.set(group.key, existed
      ? (ISO_DATE.test(previousDate || "") ? previousDate : fallbackDate)
      : today);
  }
  return result;
}
