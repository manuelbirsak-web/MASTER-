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
