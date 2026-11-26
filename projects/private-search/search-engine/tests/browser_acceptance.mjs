import { chromium, devices } from "playwright";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const root = new URL("../", import.meta.url).pathname;
const api = spawn("python", ["scripts/search_api.py"], { cwd: root, stdio: "ignore" });
const base = "http://127.0.0.1:8765";
const fixture = { results: [
  { title: "Local page", url: "https://source.example.test/page", source: "first_party_index", provider: "fixture", snippet: "Synthetic browser acceptance result." },
  { title: "Verified image", url: "https://assets.example.test/verified.jpg", source_page: "https://source.example.test/page", source: "first_party_index", provider: "fixture", snippet: "Verified synthetic image", media: { width: 1920, height: 1080, byte_size: 123456, mime_verified: true, dimensions_verified: true, original_asset_status: "NOT_ASSERTED" } },
  { title: '<img id="xss-payload" src=x onerror="window.__xss=1">', url: "javascript:alert(1)", source_page: "https://user:pass@evil.example.test/", source: "external_provider", provider: "fixture", snippet: "<script>window.__snippet=1</script>", media: { width: 1, height: 1, byte_size: 1, mime_verified: true, dimensions_verified: true, original_asset_status: "NOT_ASSERTED" } },
  { title: "Insecure image", url: "http://assets.example.test/insecure.jpg", source_page: "https://source.example.test/insecure", source: "first_party_index", provider: "fixture", snippet: "HTTP-only image candidate", media: { width: 640, height: 480, byte_size: 1000, mime_verified: true, dimensions_verified: true, original_asset_status: "NOT_ASSERTED" } }
], provider_status: [{ provider: "opensearch", status: "ok", result_count: 2 }], external_queries_enabled: false, partial: false, query_retention: "disabled" };

try {
  let ready = false;
  for (let i = 0; i < 30; i++) { try { const response = await fetch(base); if (response.ok) { ready = true; break; } } catch {} await delay(500); }
  if (!ready) throw new Error("local search UI did not become ready");
  const browser = await chromium.launch({ headless: true });
  try {
    for (const profile of [{ name: "desktop", viewport: { width: 1440, height: 1000 } }, { name: "mobile", ...devices["iPhone 13"] }]) {
      const context = await browser.newContext({ viewport: profile.viewport, isMobile: Boolean(profile.isMobile), hasTouch: Boolean(profile.hasTouch), deviceScaleFactor: profile.deviceScaleFactor || 1 });
      const page = await context.newPage();
      let apiCalls = 0; let previewRequests = 0; let submittedPayload = null;
      await page.route("**/api/search", async route => { apiCalls++; submittedPayload = route.request().postDataJSON(); await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }); });
      await page.route("https://assets.example.test/**", async route => { previewRequests++; if (route.request().headers().referer) throw new Error("image preview leaked a Referer header"); await route.fulfill({ status: 200, contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>' }); });
      await page.goto(base);
      if (await page.locator("#privacy-state").textContent() !== "LOCAL INDEX ONLY") throw new Error(profile.name + ": local-only privacy state missing");
      await page.locator("#query").fill("privacy search");
      await page.locator("#provider-filter").selectOption("first_party_index");
      await page.locator("#time-filter").selectOption("week");
      await page.locator("#language-filter").fill("nl");
      await page.locator("#domain-filter").fill("example.org");
      await page.locator("#search-button").click(); await page.locator(".result").first().waitFor();
      if (submittedPayload.filters.provider !== "first_party_index" || submittedPayload.filters.time_range !== "week" || submittedPayload.filters.language !== "nl" || submittedPayload.filters.domain !== "example.org") throw new Error(profile.name + ": search filters were not submitted correctly");
      if (apiCalls !== 1) throw new Error(profile.name + ": search API was not called exactly once");
      if (await page.locator("#xss-payload").count() !== 0 || await page.locator('a[href^="javascript:"]').count() !== 0) throw new Error(profile.name + ": untrusted HTML or javascript URL was rendered as active content");
      if (await page.evaluate(() => window.__xss || window.__snippet)) throw new Error(profile.name + ": untrusted markup executed script");
      if (await page.locator(".result").nth(2).getByRole("button", { name: /Load image preview/ }).count() !== 0) throw new Error(profile.name + ": non-HTTPS image preview was offered");
      if (await page.locator('a[href^="https://user:pass@evil.example.test"]').count() !== 0) throw new Error(profile.name + ": credential-bearing source link was rendered");
      if (previewRequests !== 0) throw new Error(profile.name + ": remote image loaded without explicit consent");
      await page.getByRole("button", { name: /Load image preview/ }).click(); await page.locator("img.media-preview").waitFor(); await page.waitForResponse("https://assets.example.test/verified.jpg"); await page.locator("img.media-preview").evaluate(image => image.decode());
      if (previewRequests !== 1) throw new Error(profile.name + ": explicit image preview did not load exactly once");
      if (await page.locator("img.media-preview").getAttribute("referrerpolicy") !== "no-referrer") throw new Error(profile.name + ": preview missing no-referrer policy");
      await context.close(); console.log("PASS browser acceptance: " + profile.name);
    }
  } finally { await browser.close(); }
} finally { api.kill("SIGTERM"); }
