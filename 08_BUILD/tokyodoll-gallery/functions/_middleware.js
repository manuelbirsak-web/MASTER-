import { createRemoteJWKSet, jwtVerify } from "jose";

const keySets = new Map();

// Public identifiers for the already-configured Production Access application.
// These are issuer/audience identifiers, not credentials. The fallback is
// deliberately restricted to the stable production hostname; no preview or
// deployment-specific hostname receives fallback configuration.
const PRODUCTION_HOST = "tokyodoll-gallery.pages.dev";
const PRODUCTION_TEAM_DOMAIN = "https://tokyodoll-gallery-pages.cloudflareaccess.com";
const PRODUCTION_ACCESS_AUD = "50062be92344f1aec3624da8e5068f0544843029fe16c396c0fff81b73dc3378";

function getAccessConfig(env, request) {
  let rawDomain = String(env?.CF_ACCESS_TEAM_DOMAIN || "").trim();
  let audience = String(env?.CF_ACCESS_AUD || "").trim();

  if (!rawDomain && !audience && new URL(request.url).hostname === PRODUCTION_HOST) {
    rawDomain = PRODUCTION_TEAM_DOMAIN;
    audience = PRODUCTION_ACCESS_AUD;
  }
  if (!rawDomain || !audience) throw new Error("ACCESS_CONFIGURATION_MISSING");
  let domain;
  try { domain = new URL(rawDomain); } catch { throw new Error("ACCESS_CONFIGURATION_INVALID"); }
  if (domain.protocol !== "https:" || domain.username || domain.password ||
      domain.pathname !== "/" || domain.search || domain.hash) {
    throw new Error("ACCESS_CONFIGURATION_INVALID");
  }
  return { issuer: domain.origin, audience };
}

function accessKeySet(issuer) {
  if (!keySets.has(issuer)) {
    keySets.set(issuer, createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer)));
  }
  return keySets.get(issuer);
}

export async function verifyAccessJwt(request, env) {
  const { issuer, audience } = getAccessConfig(env, request);
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) throw new Error("ACCESS_TOKEN_MISSING");
  const { payload } = await jwtVerify(token, accessKeySet(issuer), {
    issuer,
    audience,
    algorithms: ["RS256"],
    clockTolerance: 5
  });
  if (typeof payload.sub !== "string" || !payload.sub ||
      typeof payload.email !== "string" || !payload.email) {
    throw new Error("ACCESS_IDENTITY_MISSING");
  }
  return { sub: payload.sub, email: payload.email };
}

function harden(response) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

// Cloudflare Access remains the only login/identity provider. This middleware
// verifies its signed assertion so an uncovered Pages hostname cannot expose
// the static assets by merely forwarding a forged identity header.
export async function onRequest({ request, env, next }) {
  try {
    await verifyAccessJwt(request, env);
  } catch (error) {
    const configFailure = String(error?.message || "").startsWith("ACCESS_CONFIGURATION_");
    const missingToken = error?.message === "ACCESS_TOKEN_MISSING";
    const status = configFailure ? 503 : missingToken ? 401 : 403;
    return harden(new Response(
      configFailure ? "Cloudflare Access verification is not configured." :
      missingToken ? "Cloudflare Access authentication required." :
      "Cloudflare Access assertion is invalid.",
      { status, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    ));
  }
  return harden(await next());
}
