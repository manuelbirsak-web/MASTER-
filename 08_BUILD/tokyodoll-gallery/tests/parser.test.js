import test from "node:test";
import assert from "node:assert/strict";
import { parseThreadPage, detectChallenge, parseModelSetForTest } from "../crawler/parser.js";

const page38Fixture = `
<!doctype html><html><head><title>Tokyo Doll my collection - Page 38</title></head><body>
<div class="postcontent">
 <h3>TokyoDoll Beghe B - Set 030A - x150</h3>
 <blockquote>
  <a href="https://imx.to/u/i/2023/01/21/3pvgv2.jpg"><img src="https://image.imx.to/u/t/2023/01/21/3pvgv2.jpg"></a>
  <a href="https://imx.to/u/i/2023/01/21/3pvgv3.jpg"><img src="https://image.imx.to/u/t/2023/01/21/3pvgv3.jpg"></a>
 </blockquote>
</div>
</body></html>`;

test("page 38 fixture extracts a distinct thumbnail and original URL", () => {
  const result = parseThreadPage(page38Fixture, 38, "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/page38");
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].thumbnailUrl, "https://image.imx.to/u/t/2023/01/21/3pvgv2.jpg");
  assert.equal(result.items[0].originalUrl, "https://imx.to/u/i/2023/01/21/3pvgv2.jpg");
});

test("page 38 fixture identifies model Beghe B and set 030A", () => {
  const result = parseThreadPage(page38Fixture, 38, "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/page38");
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
