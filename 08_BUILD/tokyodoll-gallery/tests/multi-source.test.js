import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import registry from "../crawler/source-registry.json" with { type: "json" };
import { getApprovedSource, sourceApproval, validateSourceRegistry } from "../crawler/source-registry.js";
import { compareSetIdentity, exactImageKey, normalizeImageUrl, setFingerprint } from "../crawler/dedupe.js";

test("source registry is valid and unique", () => {
  assert.equal(validateSourceRegistry(registry), true);
});

test("unverified ViperGirls additions fail closed", () => {
  assert.throws(() => getApprovedSource(registry, "vipergirls-new-threads"), /blocked by fail-closed policy/);
  assert.equal(sourceApproval(registry.sources[0]).approved, false);
});


test("source approval requires dated policy evidence on the registered host", () => {
  const currentEvidenceDate = new Date().toISOString();
  const source = {
    id: "evidence-source",
    origin: "https://source.example/",
    host: "source.example",
    status: "approved",
    enabled: true,
    ageVerification: "verified",
    termsReview: "reviewed",
    termsEvidenceUrl: "https://source.example/terms",
    termsReviewedAt: currentEvidenceDate,
    termsReviewer: "reviewer-1",
    indexingPolicy: "allowed",
    robotsPolicy: "allow",
    robotsEvidenceUrl: "https://source.example/robots.txt",
    robotsCheckedAt: currentEvidenceDate,
    embedPolicy: "allowed",
    embedEvidenceUrl: "https://source.example/terms#media",
    embedReviewedAt: currentEvidenceDate,
    accessMode: "public-no-bypass"
  };
  assert.equal(sourceApproval(source).approved, true);
  assert.equal(sourceApproval({ ...source, robotsEvidenceUrl: "https://other.example/robots.txt" }).approved, false);
  assert.equal(sourceApproval({ ...source, termsReviewer: "" }).approved, false);
  assert.equal(sourceApproval({ ...source, robotsCheckedAt: "2020-01-01T00:00:00Z" }).approved, false);
});


test("legacy thread has no crawler approval bypass", () => {
  const packageRoot = fileURLToPath(new URL("..", import.meta.url));
  const result = spawnSync(process.execPath, [
    "crawler/cli.js",
    "--url", "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/",
    "--dry-run"
  ], { cwd: packageRoot, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /every source, including the legacy thread/);
});

test("disabled legacy source cannot be crawled even with its source ID", () => {
  const packageRoot = fileURLToPath(new URL("..", import.meta.url));
  const result = spawnSync(process.execPath, [
    "crawler/cli.js",
    "--url", "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/",
    "--source-id", "vipergirls-tokyodoll-legacy",
    "--output", "./staging/vipergirls-tokyodoll-legacy/data",
    "--public-output", "./staging/vipergirls-tokyodoll-legacy/public/data",
    "--dry-run"
  ], { cwd: packageRoot, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /blocked by fail-closed policy/);
});

test("unregistered sources are never approved", () => {
  assert.equal(sourceApproval(null).approved, false);
  assert.throws(() => getApprovedSource(registry, "not-registered"), /blocked by fail-closed policy/);
});

test("image URLs normalize tracking parameters and fragments", () => {
  assert.equal(
    normalizeImageUrl("https://EXAMPLE.com/a.jpg?utm_source=forum&x=1#preview"),
    "https://example.com/a.jpg?x=1"
  );
  assert.equal(exactImageKey({ originalUrl: "https://example.com/a.jpg#x" }),
    exactImageKey({ originalUrl: "https://example.com/a.jpg" }));
});

test("cross-source set deduplication requires complete identity evidence", () => {
  const a = { model:"Model A", set:"Set 01", releaseDate:"2024-02-03", photoCount:2, filenames:["01.jpg","02.jpg"] };
  const b = { model:"model a", set:"set 01", releaseDate:"2024-02-03", photoCount:2, filenames:["02.jpg","01.jpg"] };
  assert.ok(setFingerprint(a));
  assert.deepEqual(compareSetIdentity(a,b), { duplicate:true, confidence:"exact-metadata-fingerprint", autoMerge:true });
  assert.equal(compareSetIdentity(a,{...b,filenames:[]}).autoMerge,false);
  assert.equal(compareSetIdentity(a,{...b,releaseDate:""}).confidence,"insufficient-evidence");
});


test("all five approved ViperGirls sources are pinned to exact model/set posts", () => {
  const ids = [
    "vipergirls-glasha-a-002",
    "vipergirls-ziliya-c-002",
    "vipergirls-aksana-k-007",
    "vipergirls-mila-a-002",
    "vipergirls-adriana-c-012",
    "vipergirls-amelie-k-003a",
    "vipergirls-beghe-b-012"
  ];
  for (const id of ids) {
    const source = getApprovedSource(registry, id);
    assert.equal(sourceApproval(source).approved, true, id);
    assert.ok(/^\d+$/.test(String(source.targetPostId)), id);
    assert.ok(source.targetModel, id);
    assert.ok(source.targetSet, id);
    assert.equal(source.ageVerification, "user-assumed");
  }
});

test("user-assumed age provenance requires explicit TokyoDoll 18-plus approval", () => {
  const approved = registry.sources.find(source => source.id === "vipergirls-mila-a-002");
  assert.equal(sourceApproval({ ...approved, userApproved: false }).approved, false);
  assert.equal(sourceApproval({ ...approved, userApprovalScope: "" }).approved, false);
  assert.equal(sourceApproval({ ...approved, userApprovalScope: "User approved public images but gave no age assumption." }).approved, false);
});

test("post-scoped ViperGirls source cannot run without its exact post ID", () => {
  const packageRoot = fileURLToPath(new URL("..", import.meta.url));
  const result = spawnSync(process.execPath, [
    "crawler/cli.js",
    "--url", "https://vipergirls.to/threads/8222657-Mila-Azul-Ekaterina-Volkova?p=135734089",
    "--source-id", "vipergirls-mila-a-002",
    "--output", "./staging/vipergirls-mila-a-002/data",
    "--public-output", "./staging/vipergirls-mila-a-002/public/data",
    "--dry-run"
  ], { cwd: packageRoot, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /scoped to post 135734089/);
});
