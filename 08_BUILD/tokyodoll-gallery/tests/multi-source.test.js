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

test("owner-authorized ViperGirls collection threads are limited to exact registered paths", () => {
  for (const id of ["vipergirls-tokyodoll-legacy", "vipergirls-new-threads"]) {
    const source = getApprovedSource(registry, id);
    assert.equal(source.userApproved, true);
    assert.equal(source.enabled, true);
    assert.ok(source.threadPath.startsWith("/threads/"));
  }
  assert.equal(sourceApproval({ ...registry.sources[0], userApproved: false }).approved, false);
});


test("source admission uses explicit owner approval and enabled registration", () => {
  const source = {
    id: "owner-approved-source",
    origin: "https://source.example/",
    host: "source.example",
    status: "approved",
    enabled: true,
    userApproved: true
  };
  assert.equal(sourceApproval(source).approved, true);
  assert.equal(sourceApproval({ ...source, userApproved: false }).approved, false);
  assert.equal(sourceApproval({ ...source, enabled: false }).approved, false);
  assert.equal(sourceApproval({ ...source, status: "excluded" }).approved, false);
  assert.equal(sourceApproval(null).approved, false);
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
  assert.match(result.stderr, /exact owner-approved thread path/);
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


test("explicitly user-approved ViperGirls full-set sources are admitted", () => {
  for (const id of ["vipergirls-glasha-a-002", "vipergirls-ziliya-c-002", "vipergirls-aksana-k-007", "vipergirls-mila-a-002", "vipergirls-adriana-c-012"]) {
    const source = getApprovedSource(registry, id);
    assert.equal(source.userApproved, true);
    assert.equal(source.enabled, true);
    assert.equal("ageVerification" in source, false);
    assert.equal("robotsPolicy" in source, false);
    assert.ok(source.targetPostId);
    assert.ok(source.targetModel);
    assert.ok(source.targetSet);
  }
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
