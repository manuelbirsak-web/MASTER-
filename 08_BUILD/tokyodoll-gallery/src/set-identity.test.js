import test from "node:test";
import assert from "node:assert/strict";
import { cleanModelName, normalizeModelName, setIdentityKey } from "./set-identity.js";

test("normalizes ISO and parenthesized date prefixes to canonical model names", () => {
  assert.equal(cleanModelName("2016-10-19 Aksana K"), "Aksana K");
  assert.equal(cleanModelName("(02-21-2017) Rufina T"), "Rufina T");
});

test("date-prefixed and canonical model names share the same model/set identity", () => {
  assert.equal(
    setIdentityKey({ model: "2016-10-19 Aksana K", set: "002A" }),
    setIdentityKey({ model: "Aksana K", set: "002A" })
  );
  assert.equal(normalizeModelName("2016-10-19 Aksana K"), normalizeModelName("Aksana K"));
});


test("normalizes forum quote attribution and TokyoDoll.tv prefixes", () => {
  assert.equal(cleanModelName("Originally Posted by HarryG Yana K"), "Yana K");
  assert.equal(cleanModelName("TokyoDoll.tv Alisa L"), "Alisa L");
  assert.equal(normalizeModelName("TokyoDoll.tv Alisa L"), normalizeModelName("Alisa L"));
});


test("normalizes TokyoDolltv prefix without a dot", () => {
  assert.equal(cleanModelName("TokyoDolltv - Ziliya C"), "Ziliya C");
  assert.equal(normalizeModelName("TokyoDolltv - Ziliya C"), normalizeModelName("Ziliya C"));
});
