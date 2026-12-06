import test from "node:test";
import assert from "node:assert/strict";
import { assertRobotsAllowed } from "../crawler/robots-policy.js";

const robotsUrl = "https://source.example/robots.txt";
const agent = "TokyoDollGalleryIndex/1.2 (public-link-indexing; no-media-download)";

test("explicit Allow rule permits every requested thread page", () => {
  const content = "User-agent: TokyoDollGalleryIndex\nAllow: /threads/\nDisallow: /private/";
  assert.equal(assertRobotsAllowed(robotsUrl, content, [
    "https://source.example/threads/one/",
    "https://source.example/threads/two/?page=2"
  ], agent), true);
});

test("Disallow rule blocks the whole crawl before thread requests", () => {
  const content = "User-agent: *\nDisallow: /threads/";
  assert.throws(() => assertRobotsAllowed(robotsUrl, content, [
    "https://source.example/threads/one/"
  ], agent), /does not explicitly allow/);
});

test("a more specific crawler group is evaluated separately", () => {
  const content = "User-agent: *\nDisallow: /\n\nUser-agent: TokyoDollGalleryIndex\nAllow: /threads/";
  assert.equal(assertRobotsAllowed(robotsUrl, content, [
    "https://source.example/threads/one/"
  ], agent), true);
});

test("a single disallowed page blocks a multi-page request range", () => {
  const content = "User-agent: *\nAllow: /threads/\nDisallow: /threads/blocked";
  assert.throws(() => assertRobotsAllowed(robotsUrl, content, [
    "https://source.example/threads/allowed/",
    "https://source.example/threads/blocked/"
  ], agent), /blocked/);
});


test("missing robots.txt (404/410) is not a crawl prohibition", () => {
  assert.equal(assertRobotsAllowed(robotsUrl, null, ["https://source.example/threads/one/"], agent, 404), true);
  assert.equal(assertRobotsAllowed(robotsUrl, null, ["https://source.example/threads/one/"], agent, 410), true);
});

test("robots authentication and server failures remain fail-closed", () => {
  assert.throws(() => assertRobotsAllowed(robotsUrl, null, ["https://source.example/threads/one/"], agent, 403), /restricted or unreachable/);
  assert.throws(() => assertRobotsAllowed(robotsUrl, null, ["https://source.example/threads/one/"], agent, 503), /restricted or unreachable/);
});
