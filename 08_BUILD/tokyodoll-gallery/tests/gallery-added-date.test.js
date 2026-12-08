import test from "node:test";
import assert from "node:assert/strict";
import { buildAddedDateMap } from "../src/gallery-added-date.js";

test("preserves an existing set addition date across catalog rebuilds", () => {
  const groups = [{ key: "set-a" }];
  const previous = [{ key: "set-a", addedAt: "2026-11-02" }];
  assert.equal(buildAddedDateMap(groups, previous, "2026-12-07", "2026-12-08").get("set-a"), "2026-11-02");
});

test("assigns the migration baseline to existing sets without historical dates", () => {
  const groups = [{ key: "set-a" }];
  const previous = [{ key: "set-a" }];
  assert.equal(buildAddedDateMap(groups, previous, "2026-12-07", "2026-12-08").get("set-a"), "2026-12-07");
});

test("assigns today's date only to newly added sets", () => {
  const groups = [{ key: "set-a" }, { key: "set-b" }];
  const previous = [{ key: "set-a", addedAt: "2026-11-02" }];
  const result = buildAddedDateMap(groups, previous, "2026-12-07", "2026-12-08");
  assert.equal(result.get("set-a"), "2026-11-02");
  assert.equal(result.get("set-b"), "2026-12-08");
});

test("rejects invalid date baselines", () => {
  assert.throws(() => buildAddedDateMap([{ key: "set-a" }], [], "unknown", "2026-12-08"));
});
