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

// Source admission is limited to explicit owner approval and the registered source list.
// The crawler never bypasses authentication, CAPTCHA, paywalls, rate limits or anti-bot controls.
export function sourceApproval(source) {
  if (!source) return { approved: false, reasons: ["Source is not registered."] };
  const reasons = [];
  if (source.enabled !== true) reasons.push("Source is disabled.");
  if (source.status !== "approved") reasons.push("Source status is not approved.");
  if (source.userApproved !== true) reasons.push("Source has not been explicitly user-approved.");
  const hasPostScope = source.targetPostId !== undefined || source.targetModel !== undefined || source.targetSet !== undefined;
  if (hasPostScope && (!/^[0-9]+$/.test(String(source.targetPostId || "")) || !source.targetModel || !source.targetSet)) {
    reasons.push("Post-scoped source requires a numeric post ID and exact model/set identity.");
  }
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
