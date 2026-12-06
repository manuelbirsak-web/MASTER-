import test from "node:test";
import assert from "node:assert/strict";
import { extractItems, extractSampleImageUrl, hasNextUpdatePage, parseDate, parseLabel, pageUrl } from "./import-official-updates.js";

const html = `<!doctype html><html><head><title>UPDATES</title></head><body>
<ul>
<li class="col-sm-3">
  <a href="sample_04277.html"><img class="img-responsive wp-post-image" src="/thumb/p_vip_glashaa004.jpg" alt="VIP Glasha A 004"></a>
  <div class="viptag"><img src="/im/vip_tag_s.png" alt="VIP"></div>
  <div class="list-content-two-vip"><p class="date-line">Dec 6th 2026</p><p class="photo-tag">VIP PHOTOS</p><span>JPG</span></div>
</li>
<li class="col-sm-3">
  <a href="sample_04276.html"><img class="img-responsive wp-post-image" src="/thumb/m_vip_yevap007.jpg" alt="VIP Yeva P 007"></a>
  <div class="viptag"><img src="/im/vip_tag_s.png" alt="VIP"></div>
  <div class="list-content-two-vip"><p class="date-line">Dec 5th 2026</p><p class="movie-tag">VIP MOVIES</p><span>MP4</span></div>
</li>
<li class="col-sm-3">
  <a href="sample_04275.html"><img class="img-responsive wp-post-image" src="/thumb/p_glafirae014b.jpg" alt="Glafira E 014B"></a>
  <div class="list-content-two"><p class="date-line">Dec 4th 2026</p><p class="photo-tag">PHOTOS</p><span>JPG</span></div>
</li>
<li class="col-sm-3">
  <a href="sample_04274.html"><img class="img-responsive wp-post-image" src="https://evil.example/thumb.jpg" alt="Aksana K 007"></a>
  <div class="list-content-two"><p class="date-line">Dec 3rd 2026</p><p class="movie-tag">MOVIES</p></div>
</li>
</ul></body></html>`;

test("imports public photo metadata, including VIP photos, and excludes movie products", () => {
  const items = extractItems(html, "https://www.tokyodoll.tv/update.html");
  assert.equal(items.length, 2, JSON.stringify(items));
  assert.deepEqual(items.map(item => [item.id, item.model, item.set, item.contentType, item.publishedAt]), [
    ["tokyodoll-official-04277", "Glasha A", "004", "VIP PHOTOS", "2026-12-06"],
    ["tokyodoll-official-04275", "Glafira E", "014B", "PHOTOS", "2026-12-04"]
  ]);
  assert.equal(items[0].thumbnailUrl, "https://www.tokyodoll.tv/thumb/p_vip_glashaa004.jpg");
  assert.equal(items[1].thumbnailUrl, "https://www.tokyodoll.tv/thumb/p_glafirae014b.jpg");
  assert.equal(items[0].originalUrl, "https://www.tokyodoll.tv/sample_04277.html");
});

test("rejects off-host sample and thumbnail URLs", () => {
  const malicious = html.replace('href="sample_04277.html"', 'href="https://evil.example/sample_04277.html"');
  assert.equal(extractItems(malicious, "https://www.tokyodoll.tv/update.html").length, 2);
});

test("parses publication dates and set labels", () => {
  assert.equal(parseDate("NEW Dec 6th 2026"), "2026-12-06");
  assert.deepEqual(parseLabel("VIP Glasha A 004"), { model: "Glasha A", set: "004" });
});

test("uses the publisher's real update pagination", () => {
  assert.equal(pageUrl(1), "https://www.tokyodoll.tv/update.html");
  assert.equal(pageUrl(2), "https://www.tokyodoll.tv/update_01.html");
  assert.equal(pageUrl(14), "https://www.tokyodoll.tv/update_13.html");
});

test("extracts only publisher-hosted public sample images", () => {
  const sample = '<div class="single_full_image"><img src="https://www.tokyodoll.tv/sample/VIP_GlashaA004.jpg"></div>';
  assert.equal(extractSampleImageUrl(sample, "https://www.tokyodoll.tv/sample_04277.html"), "https://www.tokyodoll.tv/sample/VIP_GlashaA004.jpg");
  assert.equal(extractSampleImageUrl('<div class="single_full_image"><img src="https://evil.example/image.jpg"></div>', "https://www.tokyodoll.tv/sample_04277.html"), null);
  assert.equal(extractSampleImageUrl('<div><img src="/member_123.html"></div>', "https://www.tokyodoll.tv/sample_04277.html"), null);
});

test("stops at the publisher's last numbered page without requesting a missing page", () => {
  const pageOne = '<a href="update_01.html">2</a><a href="update_13.html">14</a>';
  const lastPage = '<a href="update_12.html">13</a>';
  assert.equal(hasNextUpdatePage(pageOne, 1, "https://www.tokyodoll.tv/update.html"), true);
  assert.equal(hasNextUpdatePage(lastPage, 14, "https://www.tokyodoll.tv/update_13.html"), false);
});
