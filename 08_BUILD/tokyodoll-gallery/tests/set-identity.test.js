import test from "node:test";
import assert from "node:assert/strict";
import { cleanModelName, expectedPhotoCount, isPhotoItem, setIdentityKey } from "../src/set-identity.js";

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

test("forum navigation links and UI icons are not counted as photo records", () => {
  assert.equal(isPhotoItem({
    originalKind: "image-viewer",
    originalUrl: "https://vipergirls.to/threads/1467435/showthread.php?p=14341783",
    thumbnailUrl: "https://vipergirls.to/threads/1467435/images/viper-red/buttons/viewpost-right.png"
  }), false);
});

