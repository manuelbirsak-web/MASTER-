import test from "node:test";
import assert from "node:assert/strict";
import { extractItems, pageUrl, parseDate, parseLabel } from "../scripts/import-official-updates.js";

test("official update parser extracts only sample-page metadata, never media", () => {
  const html = `<!doctype html><html><body>
    <div class="update"><h3><a href="/sample_04260.html">Glafira E 014A</a></h3>
    <p>NEW Nov 19th 2026 PHOTOS JPG</p></div>
    <div><a href="/sample_04261.html">VIP Renata L 001A</a><p>Nov 18th 2026 MOVIES MP4</p></div>
    <a href="/member/login">Member login</a>
    <img src="/images/preview.jpg">
  </body></html>`;
  const items = extractItems(html,"https://www.tokyodoll.tv/update.html");
  assert.equal(items.length,2);
  assert.equal(items[0].model,"Glafira E");
  assert.equal(items[0].set,"014A");
  assert.equal(items[0].publishedAt,"2026-11-19");
  assert.equal(items[0].thumbnailUrl,null);
  assert.equal(items[0].originalKind,"official-sample-page");
  assert.equal(items[0].originalUrl,"https://www.tokyodoll.tv/sample_04260.html");
  assert.equal(items[1].model,"Renata L");
  assert.equal(items[1].set,"001A");
});
test("date and label parsing reject ambiguous metadata",()=>{
  assert.equal(parseDate("NEW Nov 19th 2026 PHOTOS JPG"),"2026-11-19");
  assert.equal(parseDate("date unknown"),null);
  assert.deepEqual(parseLabel("VIP Yeva P 007"),{model:"Yeva P",set:"007"});
  assert.deepEqual(parseLabel("unstructured title"),{model:"",set:""});
});

test("official update parser handles the live card layout and deduplicates paired links", () => {
  const html = `<ul><li class="col-sm-3">
    <h3><a href="https://www.tokyodoll.tv/sample_04277.html" class="basecolor">VIP Glasha A 004</a></h3>
    <a href="https://www.tokyodoll.tv/sample_04277.html" class="article-link basecolor">
      <img alt="VIP Glasha A 004" title="VIP Glasha A 004">
      <div><p class="new-tag">NEW</p><p class="date-line">Dec 6th 2026</p><p class="photo-tag">VIP PHOTOS</p>JPG</div>
    </a>
  </li></ul>`;
  const items = extractItems(html, "https://www.tokyodoll.tv/update.html");
  assert.equal(items.length, 1);
  assert.equal(items[0].model, "Glasha A");
  assert.equal(items[0].set, "004");
  assert.equal(items[0].publishedAt, "2026-12-06");
  assert.equal(items[0].contentType, "VIP PHOTOS");
  assert.equal(items[0].thumbnailUrl, null);
  assert.equal(items[0].ageProvenanceStatus, "source-2257-declaration");
});
test("official update pagination follows the source's numbered update pages", () => {
  assert.equal(pageUrl(1), "https://www.tokyodoll.tv/update.html");
  assert.equal(pageUrl(2), "https://www.tokyodoll.tv/update_01.html");
  assert.equal(pageUrl(14), "https://www.tokyodoll.tv/update_13.html");
});
