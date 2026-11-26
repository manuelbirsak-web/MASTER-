import fs from "node:fs/promises";
import path from "node:path";
import { getApprovedSource, readSourceRegistry } from "./source-registry.js";
import { normalizeImageUrl } from "./dedupe.js";

function argsOf(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) continue;
    const key = argv[i].slice(2);
    out[key] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
  }
  return out;
}

function normaliseSubject(value) { return String(value || "").normalize("NFKC").toLocaleLowerCase("en-US").replace(/\s+/g, " ").trim(); }
function isHttpsUrl(value) { try { return new URL(value).protocol === "https:"; } catch { return false; } }
function isSourceUrl(value, host) { try { const url = new URL(value); return url.protocol === "https:" && url.hostname.toLowerCase() === host.toLowerCase(); } catch { return false; } }

export function validateMaterialEvidence(evidence, expectedSubject = "") {
  const subject = normaliseSubject(expectedSubject);
  return Boolean(
    evidence && subject && normaliseSubject(evidence.subjectName) === subject && evidence.identityMatch === true && evidence.evidenceScope === "specific-subject" &&
    evidence.status === "verified" &&
    evidence.subjectAge === "18+" &&
    ["official-profile", "verified-document", "reliable-editorial-source"].includes(evidence.evidenceType) &&
    typeof evidence.evidenceUrl === "string" && (() => { try { return new URL(evidence.evidenceUrl).protocol === "https:"; } catch { return false; } })() &&
    typeof evidence.reviewedAt === "string" && !Number.isNaN(Date.parse(evidence.reviewedAt)) &&
    typeof evidence.reviewer === "string" && evidence.reviewer.trim().length >= 2 &&
    typeof evidence.rationale === "string" && evidence.rationale.trim().length >= 20
  );
}

export function mergeCatalogs({ baseCatalog, stagedCatalogs, registry, materialReviews }) {
  if (!baseCatalog || !Array.isArray(baseCatalog.items)) throw new Error("Base catalog must contain an items array.");
  if (!Array.isArray(stagedCatalogs) || !Array.isArray(materialReviews)) throw new Error("Staged catalogs and material reviews must be arrays.");

  const reviewByUrl = new Map();
  for (const review of materialReviews) {
    const key = normalizeImageUrl(review?.originalUrl);
    if (!key || reviewByUrl.has(key)) throw new Error("Material review URLs must be valid and unique.");
    reviewByUrl.set(key, review);
  }

  const merged = baseCatalog.items.map(item => ({ ...item }));
  const byUrl = new Map();
  for (const item of merged) {
    const key = normalizeImageUrl(item.originalUrl);
    if (key && !byUrl.has(key)) byUrl.set(key, item);
  }

  const report = { accepted: 0, duplicates: 0, blocked: [], conflicts: [] };
  for (const batch of stagedCatalogs) {
    const sourceId = batch.sourceId;
    const source = getApprovedSource(registry, sourceId);
    if (!batch.catalog || !Array.isArray(batch.catalog.items)) throw new Error("Staging catalog is invalid for " + sourceId);

    for (const incoming of batch.catalog.items) {
      const key = normalizeImageUrl(incoming.originalUrl);
      const evidence = reviewByUrl.get(key);
      const validImageDestination = key && isHttpsUrl(key) &&
        ["direct-image", "image-viewer"].includes(incoming.originalKind) &&
        isHttpsUrl(incoming.thumbnailUrl);
      const validSourceProvenance = isSourceUrl(incoming.sourcePost, source.host) &&
        isSourceUrl(incoming.sourcePageUrl, source.host);
      const evidenceValid = validateMaterialEvidence(evidence, incoming.model);
      if (!validImageDestination || !validSourceProvenance || incoming.sourceId !== sourceId || !evidenceValid) {
        const reason = !key ? "invalid-original-url" :
          !validImageDestination ? "image-or-thumbnail-destination-not-https-or-unsupported" :
          !validSourceProvenance ? "source-post-provenance-host-mismatch" :
          incoming.sourceId !== sourceId ? "source-id-mismatch" :
          "missing-or-insufficient-item-level-adult-provenance";
        report.blocked.push({ sourceId, itemId: incoming.id || null, originalUrl: incoming.originalUrl || null, reason });
        continue;
      }

      const approvedRecord = {
        ...incoming,
        originalUrl: key,
        ageProvenance: {
          status: evidence.status,
          subjectAge: evidence.subjectAge,
          subjectName: evidence.subjectName,
          identityMatch: evidence.identityMatch,
          evidenceScope: evidence.evidenceScope,
          evidenceType: evidence.evidenceType,
          evidenceUrl: evidence.evidenceUrl,
          reviewedAt: evidence.reviewedAt,
          reviewer: evidence.reviewer,
          rationale: evidence.rationale
        },
        sourceProvenance: [{
          sourceId,
          sourcePost: incoming.sourcePost || null,
          sourcePageUrl: incoming.sourcePageUrl || null,
          ageProvenance: {
            status: evidence.status,
            subjectAge: evidence.subjectAge,
            subjectName: evidence.subjectName,
            identityMatch: evidence.identityMatch,
            evidenceScope: evidence.evidenceScope,
            evidenceType: evidence.evidenceType,
            evidenceUrl: evidence.evidenceUrl,
            reviewedAt: evidence.reviewedAt,
            reviewer: evidence.reviewer,
            rationale: evidence.rationale
          }
        }]
      };

      const existing = byUrl.get(key);
      if (!existing) {
        merged.push(approvedRecord);
        byUrl.set(key, approvedRecord);
        report.accepted++;
        continue;
      }

      report.duplicates++;
      existing.sourceProvenance = [...(existing.sourceProvenance || [{
        sourceId: existing.sourceId || "legacy-catalog",
        sourcePost: existing.sourcePost || null,
        sourcePageUrl: existing.sourcePageUrl || null
      }]), ...approvedRecord.sourceProvenance];
      const sameMetadata = (existing.model || "") === (approvedRecord.model || "") &&
        (existing.set || "") === (approvedRecord.set || "");
      if (!sameMetadata) {
        existing.metadataConflict = true;
        existing.metadataConflicts = [...(existing.metadataConflicts || []), {
          sourceId, model: approvedRecord.model || "", set: approvedRecord.set || "",
          sourcePost: approvedRecord.sourcePost
        }];
        report.conflicts.push({ originalUrl: key, existingModel: existing.model || "", existingSet: existing.set || "", incomingModel: approvedRecord.model || "", incomingSet: approvedRecord.set || "" });
      }
    }
  }

  return {
    catalog: { schemaVersion: 1, sourceThread: "multi-source-staging-merge", generatedAt: new Date().toISOString(), items: merged },
    report
  };
}

async function readJson(file) { return JSON.parse(await fs.readFile(file, "utf8")); }

async function readCatalog(file) {
  const data = await readJson(file);
  if (Array.isArray(data.items)) return data;
  if (!Array.isArray(data.pageFiles)) throw new Error("Catalog input must be a catalog or chunk manifest: " + file);
  const items = [];
  for (const relative of data.pageFiles) {
    const root = path.resolve(path.dirname(file));
    const resolved = path.resolve(root, relative);
    if (!resolved.startsWith(root + path.sep)) throw new Error("Catalog manifest contains an unsafe chunk path.");
    const page = await readJson(resolved);
    if (!Array.isArray(page.items)) throw new Error("Invalid catalog chunk: " + resolved);
    items.push(...page.items);
  }
  return { ...data, items };
}

async function main() {
  const args = argsOf(process.argv.slice(2));
  for (const required of ["base-catalog", "staging-root", "source-ids", "material-reviews", "output"]) {
    if (!args[required]) throw new Error("Required argument missing: --" + required);
  }
  const output = path.resolve(args.output);
  const stagingRoot = path.resolve(args["staging-root"]);
  if (!output.startsWith(stagingRoot + path.sep)) throw new Error("Merge output must remain inside the staging root; production output is prohibited.");
  const sourceIds = args["source-ids"].split(",").map(x => x.trim()).filter(Boolean);
  if (sourceIds.length === 0 || new Set(sourceIds).size !== sourceIds.length) throw new Error("Provide one or more unique source IDs.");
  const [baseCatalog, registry, materialReviews] = await Promise.all([
    readCatalog(path.resolve(args["base-catalog"])),
    readSourceRegistry(),
    readJson(path.resolve(args["material-reviews"]))
  ]);
  if (!Array.isArray(materialReviews.items)) throw new Error("Material review file must contain an items array.");
  const stagedCatalogs = [];
  for (const sourceId of sourceIds) {
    const sourceRoot = path.resolve(stagingRoot, sourceId);
    if (!sourceRoot.startsWith(stagingRoot + path.sep)) throw new Error("Invalid source staging path.");
    const catalog = await readCatalog(path.join(sourceRoot, "data", "catalog.json"));
    stagedCatalogs.push({ sourceId, catalog });
  }
  const result = mergeCatalogs({ baseCatalog, stagedCatalogs, registry, materialReviews: materialReviews.items });
  await fs.mkdir(path.dirname(output), { recursive: true });
  const temp = output + "." + process.pid + ".tmp";
  await fs.writeFile(temp, JSON.stringify(result.catalog, null, 2) + "\n", "utf8");
  await fs.rename(temp, output);
  const reportPath = output.toLowerCase().endsWith(".json") ? output.replace(/\.json$/i, ".report.json") : output + ".report.json";
  await fs.writeFile(reportPath, JSON.stringify(result.report, null, 2) + "\n", "utf8");
  console.log(JSON.stringify({ output, reportPath, ...result.report, totalItems: result.catalog.items.length }, null, 2));
}

if (process.argv[1] && import.meta.url === new URL("file://" + path.resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
