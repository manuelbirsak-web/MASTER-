import test from "node:test";
import assert from "node:assert/strict";
import { parseThreadPage, detectChallenge, parseModelSetForTest, threadPageUrl } from "./parser.js";

const pageUrl = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/?page=38";
const html = `<!doctype html><html><head><title>Tokyo Doll my collection - Page 38</title></head><body>
<a href="https://ads.example/ad.jpg"><img src="https://ads.example/ad-thumb.jpg"></a>
<ul><li class="postbitlegacy postbitim postcontainer old" id="post_124001194">
<h2 class="title icon">TokyoDoll Beghe B - Set 030A - x150</h2>\n<a href="https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection?p=124001194#post124001194">post</a>
<blockquote class="postcontent restore">
<a href="https://imx.to/u/i/2023/01/21/3pvgv2.jpg"><img src="https://image.imx.to/u/t/2023/01/21/3pvgv2.jpg"></a>
<a href="https://imx.to/i/2p9oi5"><img src="https://image.imx.to/u/t/viewer-thumb.jpg"></a>
</blockquote></li></ul></body></html>`;

test("builds forum pagination URLs with the page query parameter", () => {
  assert.equal(threadPageUrl(1), "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/");
  assert.equal(threadPageUrl(38), "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/?page=38");
});

test("extracts direct and viewer image destinations only from forum post bodies", () => {
  const result = parseThreadPage(html, 38, pageUrl);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].originalKind, "direct-image");
  assert.equal(result.items[0].model, "Beghe B");
  assert.equal(result.items[0].set, "030A");
  assert.equal(result.items[0].originalUrl, "https://imx.to/u/i/2023/01/21/3pvgv2.jpg");
  assert.equal(result.items[0].thumbnailUrl, "https://image.imx.to/u/t/2023/01/21/3pvgv2.jpg");
  assert.match(result.items[0].sourcePost, /p=124001194/);
  assert.equal(result.items[0].postId, "124001194");
});

test("retains viewer URLs without classifying them as direct image files", () => {
  const result = parseThreadPage(html.replace("https://imx.to/u/i/2023/01/21/3pvgv2.jpg", "https://imx.to/i/2p9oi5"), 38, pageUrl);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].originalKind, "image-viewer");
  assert.equal(result.items[0].resolutionStatus, "viewer-link-unresolved");
});

test("parses model and set labels", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDoll Beghe B - Set 030A - x150"), { model: "Beghe B", set: "030A" });
});

test("stops on access denial and challenge pages", () => {
  assert.equal(detectChallenge("anything", 403), "HTTP_403");
  assert.equal(detectChallenge("<title>Checking your browser</title>", 200), "CHALLENGE_OR_ACCESS_DENIED");
});


test("retains exact IMX viewer destinations without mislabeling them as direct files", () => {
  const viewerHtml = `<!doctype html><html><head><title>Tokyo Doll my collection</title></head><body>
    <li class="postbitlegacy postcontainer" id="post_102042573">
      <h2 class="title">TokyoDoll Model A - Set 001A</h2>
      <blockquote class="postcontent">
        <a href="https://imx.to/i/2p9oe6"><img src="https://image.imx.to/u/t/2021/10/11/2p9oe6.jpeg"></a>
      </blockquote>
    </li>
  </body></html>`;
  const result = parseThreadPage(viewerHtml, 1, "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/");
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].originalUrl, "https://imx.to/i/2p9oe6");
  assert.equal(result.items[0].originalKind, "image-viewer");
  assert.equal(result.items[0].resolutionStatus, "viewer-link-unresolved");
  assert.equal(result.items[0].thumbnailUrl, "https://image.imx.to/u/t/2021/10/11/2p9oe6.jpeg");
});


test("accepts other TokyoDoll thread titles while rejecting unrelated pages", () => {
  assert.equal(detectChallenge("<title>Tokyo Doll Collection - Page 1</title><li class='postbit'></li>", 200), null);
  assert.equal(detectChallenge("<title>TokyoDoll Special Collection</title><li class='postbit'></li>", 200), null);
  assert.equal(detectChallenge("<title>Unrelated collection</title><li class='postbit'></li>", 200), "UNEXPECTED_PAGE_LAYOUT");
});

test("supports ViperGirls path-style pagination for additional TokyoDoll threads", () => {
  const base = "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection";
  assert.equal(threadPageUrl(1, base), base);
  assert.equal(threadPageUrl(2, base), base + "/page2");
  assert.equal(threadPageUrl(13, "https://vipergirls.to/threads/1467435-TokyoDoll-Special-Collection"), "https://vipergirls.to/threads/1467435-TokyoDoll-Special-Collection/page13");
});
test("accepts other TokyoDoll thread titles but rejects unrelated pages", () => {
  assert.equal(detectChallenge("<title>Tokyo Doll Collection</title><li class='postbit'></li>", 200), null);
  assert.equal(detectChallenge("<title>TokyoDoll Special Collection</title><li class='postbit'></li>", 200), null);
  assert.equal(detectChallenge("<title>Unrelated collection</title><li class='postbit'></li>", 200), "UNEXPECTED_PAGE_LAYOUT");
});


test("excludes insecure HTTP image anchors from indexed records", () => {
  const html = `<!doctype html><html><head><title>Tokyo Doll Collection</title></head><body>
    <li class="postbitlegacy postbitim postcontainer" id="post_18449708">
      <heading class="title icon"><a>TokyoDoll - Milana R - Set 1A - x170</a></heading>
      <div id="post_message_18449708">
        <a href="http://imx.to/img-5702f84e37c06.html"><img src="http://image.imx.to/u/t/thumb.jpg"></a>
      </div>
    </li></body></html>`;
  const result = parseThreadPage(html, 1, "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection/", null, { requireIdentity: true });
  assert.equal(result.items.length, 0);
});

test("extracts model/set from body when thread title is generic", () => {
  const html = `<!doctype html><html><head><title>TokyoDoll Special Collection</title></head><body>
    <li class="postbitlegacy postbitim postcontainer" id="post_18449708">
      <heading class="title icon"><a>TokyoDoll Special Collection</a></heading>
      <div id="post_message_18449708">Alisa L - Set 1A
        <a href="https://imx.to/img-5702f84e37c06.html"><img src="https://image.imx.to/u/t/2026/12/06/thumb.jpg"></a>
      </div>
    </li></body></html>`;
  const result = parseThreadPage(html, 1, "https://vipergirls.to/threads/1467435-TokyoDoll-Special-Collection/", null, { requireIdentity: true });
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].model, "Alisa L");
  assert.equal(result.items[0].set, "1A");
  assert.equal(result.items[0].originalKind, "image-viewer");
});

test("retains HTTPS image-anchor links as unresolved viewers without fetching them", () => {
  const html = `<!doctype html><html><head><title>Tokyo Doll Collection</title></head><body>
    <li class="postbitlegacy postbitim postcontainer" id="post_18449708">
      <heading class="title icon"><a>TokyoDoll - Milana R - Set 1A - x170</a></heading>
      <div id="post_message_18449708">
        <a href="https://viper.click/example"><img src="https://image.imx.to/u/t/thumb.jpg"></a>
      </div>
    </li></body></html>`;
  const result = parseThreadPage(html, 1, "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection/", null, { requireIdentity: true });
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].originalKind, "image-viewer");
  assert.equal(result.items[0].resolutionStatus, "viewer-link-unresolved");
  assert.equal(result.items[0].originalUrl, "https://viper.click/example");
});

test("normalizes bracketed TokyoDoll.tv model prefixes", () => {
  assert.deepEqual(parseModelSetForTest("[TokyoDoll.tv] Kristina M - Set 006 - x240"), { model: "Kristina M", set: "006" });
});

test("parses actual ViperGirls postbitlegacy DOM and post_message body", () => {
  const html = `<!doctype html><html><head><title>Tokyo Doll Collection</title></head><body>
    <li class="postbitlegacy postbitim postcontainer" id="post_18449708">
      <div class="postbody"><div class="postrow"><div class="content">
        <heading class="title icon"><a href="https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection/?p=18449708#post18449708">TokyoDoll - Milana R - Set 1A - x170</a></heading>
        <div id="post_message_18449708">
          <a href="https://imx.to/i/abc123"><img src="https://image.imx.to/u/t/2026/12/06/thumb.jpg"></a>
        </div>
      </div></div></div>
    </li></body></html>`;
  const result = parseThreadPage(html, 1, "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection/", null, { requireIdentity: true });
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].model, "Milana R");
  assert.equal(result.items[0].set, "1A");
  assert.equal(result.items[0].postId, "18449708");
  assert.equal(result.items[0].originalKind, "image-viewer");
});

test("skips non-set posts when a collection source requires exact model/set identity", () => {
  const unrelated = `<!doctype html><html><head><title>Tokyo Doll Collection</title></head><body>
    <li class="postbit" id="post_123"><h2 class="title">General discussion</h2>
      <blockquote class="postcontent"><a href="https://imx.to/u/i/2023/01/21/3pvgv2.jpg"><img src="https://image.imx.to/u/t/2023/01/21/3pvgv2.jpg"></a></blockquote>
    </li></body></html>`;
  assert.equal(parseThreadPage(unrelated, 1, "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection/", null, { requireIdentity: true }).items.length, 0);
});

test("model/set parser handles dash-separated TokyoDoll labels", () => {
  assert.deepEqual(parseModelSetForTest("Tokyodoll - Milana R - Set 1A - x170"), { model: "Milana R", set: "1A" });
  assert.deepEqual(parseModelSetForTest("TokyoDoll - Pasha T - Set 3 - x210"), { model: "Pasha T", set: "3" });
});

test("model/set parser handles ViperGirls TokyoDoll.tv title prefix", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDoll TokyoDoll.tv - Ziliya C - Set 002 - x200 - 3600px"), { model: "Ziliya C", set: "002" });
});


test("normalizes unseparated TokyoDoll.tv prefixes and forum quote attribution", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDoll.tv Alisa L - Set 006A - x145"), { model: "Alisa L", set: "006A" });
  assert.deepEqual(parseModelSetForTest("Originally Posted by HarryG Yana K - Set 004"), { model: "Yana K", set: "004" });
  assert.deepEqual(parseModelSetForTest("Originally Posted by SilverDream Yana K - Set 2"), { model: "Yana K", set: "2" });
});


test("normalizes the legacy TokyoDolltv prefix without a dot", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDolltv - Ziliya C - Set 002 - x200"), { model: "Ziliya C", set: "002" });
});
