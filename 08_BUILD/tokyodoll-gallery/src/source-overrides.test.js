import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SITE_FALLBACK, sourceOverrideFor } from "./source-overrides.js";

test("verified GirlsReleased overrides open their exact source sets", () => {
  const cases = [
    ["Alisa L", "1B", "79835"],
    ["Alisa L", "2", "142426"],
    ["Anfisa K", "2", "82515"],
    ["Kristina M", "2A", "80168"]
  ];
  for (const [model, set, setId] of cases) {
    const override = sourceOverrideFor({ model, set });
    assert.ok(override, model + " " + set + " should have a GirlsReleased override");
    assert.equal(override.sourceUrl, "https://girlsreleased.com/set/" + setId);
    assert.equal(override.sourceLabel, "GirlsReleased · " + model + " · Set " + set);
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
