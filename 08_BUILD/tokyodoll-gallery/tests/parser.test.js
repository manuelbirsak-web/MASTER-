import test from "node:test";
import assert from "node:assert/strict";
import { parseThreadPage, detectChallenge, parseModelSetForTest, threadPageUrl } from "../crawler/parser.js";

const page38Fixture = `
<!doctype html><html><head><title>Tokyo Doll my collection - Page 38</title></head><body>
<ul>
 <li class="postbit postbitlegacy postcontainer" id="post_124001194">
  <h2 class="title">TokyoDoll Beghe B - Set 030A - x150</h2>
  <a href="https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection?p=124001194#post124001194">post</a>
  <blockquote class="postcontent restore">
   <a href="https://imx.to/u/i/2023/01/21/3pvgv2.jpg"><img src="https://image.imx.to/u/t/2023/01/21/3pvgv2.jpg"></a>
   <a href="https://imx.to/u/i/2023/01/21/3pvgv3.jpg"><img src="https://image.imx.to/u/t/2023/01/21/3pvgv3.jpg"></a>
  </blockquote>
 </li>
</ul>
</body></html>`;

test("thread pagination uses the page query parameter", () => {
  assert.equal(threadPageUrl(38), "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/?page=38");
});

test("page 38 fixture extracts distinct thumbnail and original URLs", () => {
  const result = parseThreadPage(page38Fixture, 38, "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/?page=38");
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].thumbnailUrl, "https://image.imx.to/u/t/2023/01/21/3pvgv2.jpg");
  assert.equal(result.items[0].originalUrl, "https://imx.to/u/i/2023/01/21/3pvgv2.jpg");
  assert.match(result.items[0].sourcePost, /p=124001194/);
});

test("page 38 fixture identifies model Beghe B and set 030A", () => {
  const result = parseThreadPage(page38Fixture, 38, "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/?page=38");
  assert.equal(result.items[0].model, "Beghe B");
  assert.equal(result.items[0].set, "030A");
});

test("model/set parser handles a standard TokyoDoll title", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDoll Rufina T - Set 006B - x150"), { model: "Rufina T", set: "006B" });
});

test("access challenge and rate limit fail closed", () => {
  assert.equal(detectChallenge("<html>captcha verify you are human</html>", 200), "CHALLENGE_OR_ACCESS_DENIED");
  assert.equal(detectChallenge("blocked", 429), "HTTP_429");
});

test("unrelated HTML is not silently treated as a thread page", () => {
  assert.equal(detectChallenge("<html><title>login</title></html>", 200), "UNEXPECTED_PAGE_LAYOUT");
});


test("thread parser extracts complete Pixhost thumbnails from TokyoDoll.tv model titles", () => {
  const html = `
  <html><head><title>TokyoDoll TokyoDoll.tv - Ziliya C - Set 002</title></head><body>
    <li class="postbit postbitlegacy postcontainer" id="post_46774230">
      <h2 class="title">TokyoDoll TokyoDoll.tv - Ziliya C - Set 002 - x200</h2>
      <blockquote class="postcontent restore">
        <a href="https://pixhost.cc/show/306/100887937_ziliy-ac-001.jpg"><img src="https://t29.pixhost.cc/thumbs/306/100887937_ziliy-ac-001.jpg"></a>
        <a href="https://pixhost.cc/show/306/100887939_ziliy-ac-002.jpg"><img src="https://t29.pixhost.cc/thumbs/306/100887939_ziliy-ac-002.jpg"></a>
      </blockquote>
    </li>
  </body></html>`;
  const result = parseThreadPage(html, 1, "https://vipergirls.to/threads/4513943-TokyoDoll-tv-Ziliya-C-Set-002");
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].model, "Ziliya C");
  assert.equal(result.items[0].set, "002");
  assert.equal(result.items[0].thumbnailUrl, "https://t29.pixhost.cc/thumbs/306/100887937_ziliy-ac-001.jpg");
  assert.equal(result.items[0].originalUrl, "https://pixhost.cc/show/306/100887937_ziliy-ac-001.jpg");
});


test("post-scoped parsing excludes other posts on a mixed collection page", () => {
  const mixed = page38Fixture.replace("</ul>", `
    <li class="postbit postbitlegacy postcontainer" id="post_999999">
      <h2 class="title">Other Model - Set 001 - x50</h2>
      <blockquote class="postcontent restore">
        <a href="https://imx.to/i/other1"><img src="https://image.imx.to/u/t/2023/01/21/other1.jpg"></a>
      </blockquote>
    </li></ul>`);
  const result = parseThreadPage(mixed, 38, "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/?page=38", "124001194");
  assert.equal(result.items.length, 2);
  assert.ok(result.items.every(item => item.postId === "124001194"));
});


test("registered identity resolves a TokyoDoll post title without the standard Set separator", () => {
  const html = `
  <html><body>
    <li class="postbit postbitlegacy postcontainer" id="post_225983797">
      <h2 class="title">Tokyodoll 0424 Aksana K Set 007 (x100) 3600x2400</h2>
      <blockquote class="postcontent restore">
        <a href="https://img12.pixhost.cc/images/2026/01/01/aksana001.jpg"><img src="https://t12.pixhost.cc/thumbs/2026/01/01/aksana001.jpg"></a>
      </blockquote>
    </li>
  </body></html>`;
  const result = parseThreadPage(html, 1, "https://vipergirls.to/threads/12893537-Amazing-Emo-Girls-Babes-Models-Sets?p=225983797", "225983797", { model: "Aksana K", set: "007" });
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].model, "Aksana K");
  assert.equal(result.items[0].set, "007");
});


test("model/set parser preserves VIP Set identity and shorthand S codes", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDoll Adriana C - VIP Set 014B - x140"), { model: "Adriana C", set: "VIP 014B" });
  assert.deepEqual(parseModelSetForTest("TokyoDoll Ivanna L - Set VIP 008B - x150"), { model: "Ivanna L", set: "VIP 008B" });
  assert.deepEqual(parseModelSetForTest("TokyoDoll Sofya G S022B x100"), { model: "Sofya G", set: "S022B" });
});
