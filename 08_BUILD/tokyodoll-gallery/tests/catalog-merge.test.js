import test from "node:test";
import assert from "node:assert/strict";
import registry from "../crawler/source-registry.json" with { type: "json" };
import { mergeCatalogs, validateMaterialEvidence } from "../crawler/catalog-merge.js";

const approvedRegistry = {
  ...registry,
  sources: [...registry.sources, {
    id: "verified-source-one",
    name: "Verified fixture source",
    origin: "https://verified.example/",
    host: "verified.example",
    status: "approved",
    enabled: true,
    ageVerification: "verified",
    termsReview: "reviewed",
    termsEvidenceUrl: "https://verified.example/terms",
    termsReviewedAt: "2026-11-26T10:00:00Z",
    termsReviewer: "reviewer-1",
    indexingPolicy: "allowed",
    robotsPolicy: "allow",
    robotsEvidenceUrl: "https://verified.example/robots.txt",
    robotsCheckedAt: "2026-11-26T10:00:00Z",
    embedPolicy: "allowed",
    embedEvidenceUrl: "https://verified.example/terms#media",
    embedReviewedAt: "2026-11-26T10:00:00Z",
    accessMode: "public-no-bypass"
  }]
};
const evidence = {
  originalUrl: "https://images.example/photo-1.jpg",
  subjectName: "Model A",
  identityMatch: true,
  evidenceScope: "specific-subject",
  status: "verified",
  subjectAge: "18+",
  evidenceType: "official-profile",
  evidenceUrl: "https://verified.example/model/profile",
  reviewedAt: "2026-11-26T10:00:00Z",
  reviewer: "reviewer-1",
  rationale: "Official profile explicitly identifies the depicted adult subject as over eighteen."
};
const item = (overrides = {}) => ({
  id: "staged-1", sourceId: "verified-source-one",
  originalUrl: "https://images.example/photo-1.jpg",
  thumbnailUrl: "https://images.example/thumb-1.jpg",
  originalKind: "direct-image", model: "Model A", set: "SET-01",
  sourcePost: "https://verified.example/thread/post-1",
  sourcePageUrl: "https://verified.example/thread/",
  ...overrides
});

test("item-level adult provenance requires explicit, dated evidence", () => {
  assert.equal(validateMaterialEvidence(evidence, "Model A"), true);
  assert.equal(validateMaterialEvidence(evidence, "Different Model"), false);
  assert.equal(validateMaterialEvidence({ ...evidence, subjectAge: "unknown" }, "Model A"), false);
  assert.equal(validateMaterialEvidence({ ...evidence, evidenceUrl: "http://example.com" }, "Model A"), false);
  assert.equal(validateMaterialEvidence({ ...evidence, rationale: "18+" }, "Model A"), false);
});

test("new material without item-level provenance is blocked; legacy data remains intact", () => {
  const base = { schemaVersion: 1, items: [{ id: "legacy", originalUrl: "https://old.example/a.jpg" }] };
  const result = mergeCatalogs({
    baseCatalog: base,
    stagedCatalogs: [{ sourceId: "verified-source-one", catalog: { items: [item()] } }],
    registry: approvedRegistry,
    materialReviews: []
  });
  assert.equal(result.catalog.items.length, 1);
  assert.equal(result.catalog.items[0].id, "legacy");
  assert.equal(result.report.blocked.length, 1);
  assert.equal(result.report.accepted, 0);
});

test("same image URL across sources is deduplicated without overwriting conflicting metadata", () => {
  const base = { schemaVersion: 1, items: [{ id: "legacy", originalUrl: "https://images.example/photo-1.jpg", model: "Model A", set: "SET-01" }] };
  const result = mergeCatalogs({
    baseCatalog: base,
    stagedCatalogs: [{ sourceId: "verified-source-one", catalog: { items: [item({ model: "Model B", set: "SET-02" })] } }],
    registry: approvedRegistry,
    materialReviews: [{ ...evidence, subjectName: "Model B" }]
  });
  assert.equal(result.catalog.items.length, 1);
  assert.equal(result.catalog.items[0].model, "Model A");
  assert.equal(result.catalog.items[0].metadataConflict, true);
  assert.equal(result.report.duplicates, 1);
  assert.equal(result.report.conflicts.length, 1);
  assert.equal(result.catalog.items[0].sourceProvenance.length, 2);
  assert.equal(result.catalog.items[0].sourceProvenance[1].ageProvenance.status, "verified");
});

test("source identity mismatch is blocked", () => {
  const result = mergeCatalogs({
    baseCatalog: { schemaVersion: 1, items: [] },
    stagedCatalogs: [{ sourceId: "verified-source-one", catalog: { items: [item({ sourceId: "other-source" })] } }],
    registry: approvedRegistry,
    materialReviews: [evidence]
  });
  assert.equal(result.report.blocked[0].reason, "source-id-mismatch");
  assert.equal(result.catalog.items.length, 0);
});


test("source provenance must remain on the registered HTTPS host", () => {
  const result = mergeCatalogs({
    baseCatalog: { schemaVersion: 1, items: [] },
    stagedCatalogs: [{ sourceId: "verified-source-one", catalog: { items: [item({ sourcePost: "https://attacker.example/post" })] } }],
    registry: approvedRegistry,
    materialReviews: [evidence]
  });
  assert.equal(result.report.blocked[0].reason, "source-post-provenance-host-mismatch");
  assert.equal(result.catalog.items.length, 0);
});


test("non-HTTPS or unsupported media destinations are blocked", () => {
  const result = mergeCatalogs({
    baseCatalog: { schemaVersion: 1, items: [] },
    stagedCatalogs: [{ sourceId: "verified-source-one", catalog: { items: [item({ thumbnailUrl: "http://images.example/thumb.jpg" })] } }],
    registry: approvedRegistry,
    materialReviews: [evidence]
  });
  assert.equal(result.report.blocked[0].reason, "image-or-thumbnail-destination-not-https-or-unsupported");
  assert.equal(result.catalog.items.length, 0);
});

test("unapproved sources cannot enter a merge", () => {
  assert.throws(() => mergeCatalogs({
    baseCatalog: { schemaVersion: 1, items: [] },
    stagedCatalogs: [{ sourceId: "vipergirls-new-threads", catalog: { items: [] } }],
    registry,
    materialReviews: []
  }), /blocked by fail-closed policy/);
});
