import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "./_middleware.js";

const context = (nextResponse = new Response("private content", { status: 200 })) => ({
  request: new Request("https://gallery.example/"),
  // Authentication is enforced upstream by Cloudflare Access, not by this Pages middleware.
  env: {},
  next: async () => nextResponse
});

test("passes the upstream Cloudflare Access decision through unchanged", async () => {
  const upstream = new Response("private content", { status: 200 });
  const response = await onRequest(context(upstream));
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "private content");
});

test("adds private and anti-indexing headers to successful responses", async () => {
  const response = await onRequest(context());
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
});

test("preserves upstream error responses while applying security headers", async () => {
  const response = await onRequest(context(new Response("upstream denied", { status: 403 })));
  assert.equal(response.status, 403);
  assert.equal(await response.text(), "upstream denied");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
});
