import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "./_middleware.js";

const env = { GALLERY_USERNAME: "private-user", GALLERY_PASSWORD: "test-secret" };
const context = (authorization, configuredEnv = env) => ({
  request: new Request("https://gallery.example/", {
    headers: authorization ? { Authorization: authorization } : {}
  }),
  env: configuredEnv,
  next: async () => new Response("private content", { status: 200 })
});
const basic = (value) => `Basic ${Buffer.from(value, "utf8").toString("base64")}`;

test("fails closed when credentials are not configured", async () => {
  const response = await onRequest(context(null, {}));
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("rejects anonymous requests with an authentication challenge", async () => {
  const response = await onRequest(context(null));
  assert.equal(response.status, 401);
  assert.match(response.headers.get("www-authenticate"), /^Basic realm=/);
});

test("rejects incorrect credentials", async () => {
  const response = await onRequest(context(basic("private-user:wrong")));
  assert.equal(response.status, 401);
});

test("allows correct credentials and marks responses private/no-store", async () => {
  const response = await onRequest(context(basic("private-user:test-secret")));
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "private content");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
});
