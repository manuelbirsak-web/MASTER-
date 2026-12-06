import fs from "node:fs/promises";
import path from "node:path";

// The registry is a catalog of configured sources, not a technical admission
// framework. Minimum safeguards remain: enabled source, adult material,
// and no bypass of third-party access controls.
export function sourceApproval(source) {
  if (!source) return { approved: false, reasons: ["Source is not registered."] };
  const reasons = [];
  if (source.enabled !== true) reasons.push("Source is disabled.");
  if (source.status !== "approved") reasons.push("Source status is not approved.");
  if (source.ageVerification !== "verified") reasons.push("Adult material has not been verified.");
  if (source.accessMode !== "public-no-bypass") reasons.push("Source access would require bypass or is not confirmed public.");
  return { approved: reasons.length === 0, reasons };
}

export function getApprovedSource(registry, id) {
  const source = registry?.sources?.find(entry => entry.id === id);
  const result = sourceApproval(source);
  if (!result.approved) throw new Error("Source unavailable: " + result.reasons.join(" "));
  return source;
}

export async function readSourceRegistry(file = path.join("crawler", "source-registry.json")) {
  return JSON.parse(await fs.readFile(file, "utf8"));
}
