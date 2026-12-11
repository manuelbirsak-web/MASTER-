import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SITE_FALLBACK, sourceOverrideFor } from "./source-overrides.js";

test("GirlsReleased overrides skip exact set-ID verification and open the archive", () => {
  const cases = [
    ["Alisa L", "1B"],
    ["Alisa L", "2"],
    ["Anfisa K", "2"],
    ["Kristina M", "2A"]
  ];
  for (const [model, set] of cases) {
    const override = sourceOverrideFor({ model, set });
    assert.ok(override, model + " " + set + " should have a GirlsReleased override");
    assert.equal(override.sourceUrl, SITE_FALLBACK.sourceUrl);
    assert.match(override.sourceLabel, /GirlsReleased-archief/);
    assert.equal(override.sourceUrl.includes("/set/"), false);
  }
});
test("mapped identities without an exact set ID open the site-level archive", () => {
  const override = sourceOverrideFor({ model: "Asya N", set: "001A" });
  assert.equal(override.sourceUrl, SITE_FALLBACK.sourceUrl);
});

test("GirlsReleased override identity is case-insensitive and trims whitespace", () => {
  assert.deepEqual(
    sourceOverrideFor({ model: "  alisa l ", set: " 1b " }),
    sourceOverrideFor({ model: "Alisa L", set: "1B" })
  );
});

test("unknown sets do not receive a guessed GirlsReleased route", () => {
  assert.equal(sourceOverrideFor({ model: "Unknown Model", set: "999" }), null);
});

test("runtime preserves existing thumbnails and adds a visible source badge", async () => {
  const runtime = await readFile(new URL("./source-overrides-runtime.js", import.meta.url), "utf8");
  assert.doesNotMatch(runtime, /querySelector\(["']img["']\)\?\.remove\(\)/);
  assert.match(runtime, /girlsreleased-source-badge/);
  assert.match(runtime, /showSourceFallback/);
});
