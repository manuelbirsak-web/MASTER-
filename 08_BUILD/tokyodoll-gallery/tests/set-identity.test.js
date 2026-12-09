import test from "node:test";
import assert from "node:assert/strict";
import { cleanModelName, expectedPhotoCount, isPhotoItem, normalizeSetName, setIdentityKey } from "../src/set-identity.js";

test("date-prefixed and canonical model names share one set identity", () => {
  assert.equal(cleanModelName("(02-04-2019) Glasha A"), "Glasha A");
  assert.equal(cleanModelName("TokyoDoll.tv - Ziliya C"), "Ziliya C");
  assert.equal(
    setIdentityKey({ model: "(02-04-2019) Glasha A", set: "003" }),
    setIdentityKey({ model: "Glasha A", set: "003" })
  );
});

test("expected photo count is read from labels or explicit metadata", () => {
  assert.equal(expectedPhotoCount({ label: "TokyoDoll Sofya G - Set 017 - x100 - 3600px" }), 100);
  assert.equal(expectedPhotoCount({ expectedPhotoCount: 120, label: "Mila A - Set 002" }), 120);
  assert.equal(expectedPhotoCount({ label: "Model without count" }), null);
});

test("direct image and image-viewer records are renderable photos", () => {
  assert.equal(isPhotoItem({ originalKind: "direct-image", originalUrl: "https://imx.to/u/i/a.jpg", thumbnailUrl: "https://image.imx.to/u/t/a.jpg" }), true);
  assert.equal(isPhotoItem({ originalKind: "image-viewer", originalUrl: "https://imx.to/i/abc", thumbnailUrl: "https://image.imx.to/u/t/a.jpg" }), true);
  assert.equal(isPhotoItem({ originalKind: "official-sample-page", originalUrl: "https://www.tokyodoll.tv/sample_1.html", thumbnailUrl: null }), false);
});


test("normalizes alternate numeric set notations without merging VIP and standard sets", () => {
  assert.equal(normalizeSetName("2A"), "002A");
  assert.equal(normalizeSetName("002A"), "002A");
  assert.equal(normalizeSetName("S022B"), "022B");
  assert.equal(normalizeSetName("VIP 5B"), "VIP 005B");
  assert.equal(normalizeSetName("VIP S022B"), "VIP 022B");
  assert.notEqual(
    setIdentityKey({ model: "Bella A", set: "002A" }),
    setIdentityKey({ model: "Bella A", set: "VIP 002A" })
  );
});

test("alternate set notation shares a canonical set identity", () => {
  assert.equal(
    setIdentityKey({ model: "Sofya G", set: "S022B" }),
    setIdentityKey({ model: "Sofya G", set: "022B" })
  );
});
