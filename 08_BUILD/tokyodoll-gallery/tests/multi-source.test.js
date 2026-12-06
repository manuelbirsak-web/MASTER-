import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import registry from "../crawler/source-registry.json" with { type: "json" };
import { getApprovedSource, sourceApproval, readSourceRegistry } from "../crawler/source-registry.js";
import { compareSetIdentity, exactImageKey, normalizeImageUrl, setFingerprint } from "../crawler/dedupe.js";

test("source registry loads without technical admission validation", async () => {
  const loaded = await readSourceRegistry(new URL("../crawler/source-registry.json", import.meta.url));
  assert.equal(loaded.sources.length, registry.sources.length);
});

test("source selection retains only minimum safety and operational checks", () => {
  const source = {
    id: "ordinary-source", enabled: true, status: "approved",
    ageVerification: "verified", accessMode: "public-no-bypass"
  };
  assert.equal(sourceApproval(source).approved, true);
  assert.equal(sourceApproval({ ...source, ageVerification: "unknown" }).approved, false);
  assert.equal(sourceApproval({ ...source, accessMode: "unknown" }).approved, false);
  assert.equal(sourceApproval({ ...source, enabled: false }).approved, false);
  assert.equal(getApprovedSource({ sources: [source] }, source.id), source);
});

test("legacy thread cannot be crawled while its source remains disabled", () => {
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
  assert.match(result.stderr, /Source unavailable/);
});

test("unregistered sources are unavailable", () => {
  assert.equal(sourceApproval(null).approved, false);
  assert.throws(() => getApprovedSource(registry, "not-registered"), /Source unavailable/);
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
