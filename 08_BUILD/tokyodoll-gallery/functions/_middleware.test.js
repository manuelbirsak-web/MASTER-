import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { onRequest } from "./_middleware.js";

const productionDomain = "https://tokyodoll-gallery-pages.cloudflareaccess.com";
const productionAud = "50062be92344f1aec3624da8e5068f0544843029fe16c396c0fff81b73dc3378";

async function accessFixture({ audience, issuer, email = "user@example.com" } = {}) {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const kid = randomUUID();
  const jwk = await exportJWK(publicKey);
  Object.assign(jwk, { kid, alg: "RS256", use: "sig" });
  const teamDomain = issuer || `https://team-${randomUUID()}.cloudflareaccess.com`;
  const aud = audience || `aud-${randomUUID()}`;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    assert.equal(String(url), `${teamDomain}/cdn-cgi/access/certs`);
    return new Response(JSON.stringify({ keys: [jwk] }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  };
  const token = await new SignJWT({ email })
    .setProtectedHeader({ alg: "RS256", kid })
    .setIssuer(teamDomain)
    .setAudience(aud)
    .setSubject("user-subject")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(privateKey);
  return {
    env: { CF_ACCESS_TEAM_DOMAIN: teamDomain, CF_ACCESS_AUD: aud },
    token,
    restore: () => { globalThis.fetch = originalFetch; }
  };
}

function context({ env = {}, token, url = "https://gallery.example/", nextResponse = new Response("private content", { status: 200 }) } = {}) {
  const headers = token ? { "Cf-Access-Jwt-Assertion": token } : {};
  return {
    request: new Request(url, { headers }),
    env,
    next: async () => nextResponse
  };
}

test("fails closed when Access verification configuration is missing outside Production", async () => {
  let reachedApp = false;
  const response = await onRequest({
    ...context(),
    next: async () => { reachedApp = true; return new Response("private"); }
  });
  assert.equal(response.status, 503);
  assert.equal(reachedApp, false);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});

test("does not apply Production fallback to preview or deployment-specific hostnames", async () => {
  const fixture = await accessFixture({ issuer: productionDomain, audience: productionAud });
  try {
    const response = await onRequest(context({
      url: "https://preview-123.tokyodoll-gallery.pages.dev/",
      token: fixture.token
    }));
    assert.equal(response.status, 503);
    assert.match(await response.text(), /verification is not configured/);
  } finally { fixture.restore(); }
});

test("uses the existing Production Access identifiers only on the stable production hostname", async () => {
  const fixture = await accessFixture({ issuer: productionDomain, audience: productionAud });
  try {
    const response = await onRequest(context({
      url: "https://tokyodoll-gallery.pages.dev/",
      token: fixture.token
    }));
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "private content");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
  } finally { fixture.restore(); }
});

test("rejects requests without a Cloudflare Access assertion", async () => {
  let reachedApp = false;
  const response = await onRequest({
    ...context({ env: { CF_ACCESS_TEAM_DOMAIN: "https://team.cloudflareaccess.com", CF_ACCESS_AUD: "aud" } }),
    next: async () => { reachedApp = true; return new Response("private"); }
  });
  assert.equal(response.status, 401);
  assert.equal(reachedApp, false);
});

test("accepts a valid signed Access assertion for the configured issuer and audience", async () => {
  const fixture = await accessFixture();
  try {
    const response = await onRequest(context({ env: fixture.env, token: fixture.token }));
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "private content");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  } finally { fixture.restore(); }
});

test("rejects a signed token issued for a different application audience", async () => {
  const fixture = await accessFixture({ audience: "aud-correct" });
  try {
    const response = await onRequest(context({
      env: { ...fixture.env, CF_ACCESS_AUD: "aud-other" },
      token: fixture.token
    }));
    assert.equal(response.status, 403);
  } finally { fixture.restore(); }
});

test("rejects tampered assertions and does not invoke the application", async () => {
  const fixture = await accessFixture();
  try {
    const tokenParts = fixture.token.split(".");
    const signature = Buffer.from(tokenParts[2], "base64url");
    signature[0] ^= 1;
    tokenParts[2] = signature.toString("base64url");
    const tampered = tokenParts.join(".");
    let reachedApp = false;
    const response = await onRequest({
      ...context({ env: fixture.env, token: tampered }),
      next: async () => { reachedApp = true; return new Response("private"); }
    });
    assert.equal(response.status, 403);
    assert.equal(reachedApp, false);
  } finally { fixture.restore(); }
});

test("rejects assertions without a user identity email", async () => {
  const fixture = await accessFixture({ email: "" });
  try {
    const response = await onRequest(context({ env: fixture.env, token: fixture.token }));
    assert.equal(response.status, 403);
  } finally { fixture.restore(); }
});
