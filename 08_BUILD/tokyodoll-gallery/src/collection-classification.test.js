import test from "node:test";
import assert from "node:assert/strict";
import { collectionTypeFor } from "./collection-classification.js";

test("official TOKYODOLL source references are classified as new sets", () => {
  assert.equal(collectionTypeFor({
    catalogKind: "official-source-link",
    sourceId: "tokyodoll-official-updates"
  }), "new");
});

test("legacy archive image records remain in the existing collection", () => {
  assert.equal(collectionTypeFor({
    catalogKind: "image-link",
    sourceId: "vipergirls-tokyodoll-legacy"
  }), "old");
});

test("ViperGirls source-post references are not misrepresented as official new sets", () => {
  assert.equal(collectionTypeFor({
    catalogKind: "source-post-link",
    sourceId: "vipergirls-new-threads"
  }), "old");
});
