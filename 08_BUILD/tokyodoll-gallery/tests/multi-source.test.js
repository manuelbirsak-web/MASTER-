import test from "node:test";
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
