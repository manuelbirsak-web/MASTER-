import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SITE_FALLBACK, sourceOverrideFor } from "./source-overrides.js";

test("GirlsReleased archive overrides retain exact model and set labels", () => {
  const cases = [
    ["Alisa L", "1B", "Zoek Alisa L set 1B in GirlsReleased"],
    ["Alisa L", "2", "Zoek Alisa L set 2 in GirlsReleased"],
    ["Anfisa K", "2", "Zoek Anfisa K set 2 in GirlsReleased"]
  ];
  for (const [model, set, label] of cases) {
    const override = sourceOverrideFor({ model, set });
    assert.ok(override, model + " " + set + " should have a GirlsReleased override");
    assert.equal(override.sourceUrl, SITE_FALLBACK.sourceUrl);
    assert.equal(override.sourceLabel, label);
  }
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
