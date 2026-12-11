import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SITE_FALLBACK, sourceOverrideFor } from "./source-overrides.js";

test("verified GirlsReleased overrides open the exact source set", () => {
  const cases = [
    ["Alisa L", "1B", "https://girlsreleased.com/set/79835", "GirlsReleased · Alisa L · Set 1B"],
    ["Alisa L", "2", "https://girlsreleased.com/set/142426", "GirlsReleased · Alisa L · Set 2"],
    ["Anfisa K", "2", "https://girlsreleased.com/set/82515", "GirlsReleased · Anfisa K · Set 2"]
  ];
  for (const [model, set, url, label] of cases) {
    const override = sourceOverrideFor({ model, set });
    assert.ok(override, model + " " + set + " should have a GirlsReleased override");
    assert.equal(override.sourceUrl, url);
    assert.equal(override.sourceLabel, label);
  }
});

test("unverified GirlsReleased identities retain the site-level fallback, not a guessed set ID", () => {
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
