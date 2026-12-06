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

test("model/set parser handles dated VIP Set labels without a hyphen", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDoll (07-30-2017) Rufina T VIP Set 011 83471345"), { model: "(07-30-2017) Rufina T", set: "011" });
});

test("model/set parser preserves the date prefix used by the archive", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDoll (02-21-2017) Rufina T - Set 006B"), { model: "(02-21-2017) Rufina T", set: "006B" });
});

test("model-only labels retain the source model without inventing a set", () => {
  assert.deepEqual(parseModelSetForTest("TokyoDoll Adriana C - 210 images"), { model: "Adriana C", set: "" });
});

test("access challenge and rate limit fail closed", () => {
  assert.equal(detectChallenge("<html>captcha verify you are human</html>", 200), "CHALLENGE_OR_ACCESS_DENIED");
  assert.equal(detectChallenge("blocked", 429), "HTTP_429");
});

test("unrelated HTML is not silently treated as a thread page", () => {
  assert.equal(detectChallenge("<html><title>login</title></html>", 200), "UNEXPECTED_PAGE_LAYOUT");
});
