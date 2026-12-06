import test from "node:test";
import assert from "node:assert/strict";
import { extractItems, extractSampleImageUrl, parseDate, parseLabel, pageUrl } from "./import-official-updates.js";

const html = `<!doctype html><html><head><title>UPDATES</title></head><body>
<ul>
<li class="col-sm-3">
  <h3><a href="https://www.tokyodoll.tv/sample_04277.html">VIP Glasha A 004</a></h3>
  <a href="https://www.tokyodoll.tv/sample_04277.html"><p class="new-tag">NEW</p><p class="date-line">Dec 6th 2026</p><p class="photo-tag">VIP PHOTOS</p></a>
</li>
<li class="col-sm-3">
  <h3><a href="https://www.tokyodoll.tv/sample_04276.html">VIP Yeva P 007</a></h3>
  <a href="https://www.tokyodoll.tv/sample_04276.html"><p class="date-line">Dec 5th 2026</p><p class="movie-tag">VIP MOVIES</p></a>
</li>
<li class="col-sm-3">
  <h3><a href="https://www.tokyodoll.tv/sample_04275.html">Glafira E 014B</a></h3>
  <a href="https://www.tokyodoll.tv/sample_04275.html"><p class="date-line">Dec 4th 2026</p><p class="photo-tag">PHOTOS</p></a>
</li>
</ul></body></html>`;

test("imports public photo metadata, including VIP photos, but excludes movie products", () => {
  const items = extractItems(html, "https://www.tokyodoll.tv/update.html");
  assert.equal(items.length, 2, JSON.stringify(items));
  assert.deepEqual(items.map(item => [item.id, item.model, item.set, item.contentType, item.publishedAt]), [
    ["tokyodoll-official-04277", "Glasha A", "004", "VIP PHOTOS", "2026-12-06"],
    ["tokyodoll-official-04275", "Glafira E", "014B", "PHOTOS", "2026-12-04"]
  ]);
  assert.equal(items[0].thumbnailUrl, null);
  assert.equal(items[0].originalUrl, "https://www.tokyodoll.tv/sample_04277.html");
});

test("parses publication dates and set labels", () => {
  assert.equal(parseDate("NEW Dec 6th 2026"), "2026-12-06");
  assert.deepEqual(parseLabel("VIP Glasha A 004"), { model: "Glasha A", set: "004" });
});

test("uses the publisher's real update pagination", () => {
  assert.equal(pageUrl(1), "https://www.tokyodoll.tv/update.html");
  assert.equal(pageUrl(2), "https://www.tokyodoll.tv/update_01.html");
});

test("extracts only publisher-hosted public sample images", () => {
  const html = '<div class="single_full_image"><img src="https://www.tokyodoll.tv/sample/VIP_GlashaA004.jpg"></div>';
  assert.equal(extractSampleImageUrl(html, "https://www.tokyodoll.tv/sample_04277.html"), "https://www.tokyodoll.tv/sample/VIP_GlashaA004.jpg");
  assert.equal(extractSampleImageUrl('<div class="single_full_image"><img src="https://evil.example/image.jpg"></div>', "https://www.tokyodoll.tv/sample_04277.html"), null);
  assert.equal(extractSampleImageUrl('<div><img src="/member_123.html"></div>', "https://www.tokyodoll.tv/sample_04277.html"), null);
});

test("extracts only publisher-hosted public sample images", () => {
  const html = '<div class="single_full_image"><img src="https://www.tokyodoll.tv/sample/VIP_GlashaA004.jpg"></div>';
  assert.equal(extractSampleImageUrl(html, "https://www.tokyodoll.tv/sample_04277.html"), "https://www.tokyodoll.tv/sample/VIP_GlashaA004.jpg");
  assert.equal(extractSampleImageUrl('<div class="single_full_image"><img src="https://evil.example/image.jpg"></div>', "https://www.tokyodoll.tv/sample_04277.html"), null);
  assert.equal(extractSampleImageUrl('<div><img src="/member_123.html"></div>', "https://www.tokyodoll.tv/sample_04277.html"), null);
});
