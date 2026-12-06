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
  assert.equal(items.length,1);
  assert.equal(items[0].model,"Glafira E");
  assert.equal(items[0].set,"014A");
  assert.equal(items[0].publishedAt,"2026-11-19");
  assert.equal(items[0].thumbnailUrl,null);
  assert.equal(items[0].originalKind,"official-sample-page");
  assert.equal(items[0].originalUrl,"https://www.tokyodoll.tv/sample_04260.html");
  assert.equal(items.some(item => item.model === "Renata L"),false); // movie sample pages are excluded
});
test("date and label parsing reject ambiguous metadata",()=>{
  assert.equal(parseDate("NEW Nov 19th 2026 PHOTOS JPG"),"2026-11-19");
  assert.equal(parseDate("date unknown"),null);
  assert.deepEqual(parseLabel("VIP Yeva P 007"),{model:"Yeva P",set:"007"});
  assert.deepEqual(parseLabel("unstructured title"),{model:"",set:""});
});
