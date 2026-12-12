import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "./_middleware.js";

function context(url, nextResponse = new Response("private content", { status: 200 })) {
  return {
    request: new Request(url),
    next: async () => nextResponse
  };
}

test("allows static assets on the stable production hostname without requiring an origin JWT header", async () => {
  let reachedApp = false;
  const response = await onRequest({
    ...context("https://tokyodoll-gallery.pages.dev/assets/app.js"),
    next: async () => { reachedApp = true; return new Response("asset", { status: 200 }); }
  });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "asset");
  assert.equal(reachedApp, true);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
});

test("keeps preview and deployment-specific hostnames closed", async () => {
  let reachedApp = false;
  for (const url of [
    "https://preview-123.tokyodoll-gallery.pages.dev/",
    "https://336f2d32.tokyodoll-gallery.pages.dev/",
    "https://tokyodoll-gallery-git-main.example.pages.dev/"
  ]) {
    const response = await onRequest({
      ...context(url),
      next: async () => { reachedApp = true; return new Response("private"); }
    });
    assert.equal(response.status, 404);
    assert.equal(await response.text(), "Not found");
  }
  assert.equal(reachedApp, false);
});

test("does not rewrite the application response body or status on production", async () => {
  const response = await onRequest(context(
    "https://tokyodoll-gallery.pages.dev/api/library",
    new Response(JSON.stringify({ favorites: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    })
  ));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { favorites: [] });
});
