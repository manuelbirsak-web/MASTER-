import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAddedDateMap,
  getAddedDateOptions,
  filterGroupsByAddedDate
} from "../src/gallery-added-date.js";

test("preserves an existing set addition date across catalog rebuilds", () => {
  const groups = [{ key: "set-a" }];
  const previous = [{ key: "set-a", addedAt: "2026-11-02" }];
  assert.equal(buildAddedDateMap(groups, previous, "2026-12-07", "2026-12-08").get("set-a"), "2026-11-02");
});

test("uses the first verifiable historical index date for legacy sets", () => {
  const groups = [{ key: "set-a" }, { key: "set-b" }];
  const previous = [{ key: "set-a" }, { key: "set-b" }];
  const baseline = { "set-a": "2026-12-06", "set-b": "2026-12-07" };
  const result = buildAddedDateMap(groups, previous, "2026-12-08", "2026-12-08", baseline);
  assert.equal(result.get("set-a"), "2026-12-06");
  assert.equal(result.get("set-b"), "2026-12-07");
});

test("preserves persisted addedAt values over historical migration values", () => {
  const groups = [{ key: "set-a" }];
  const previous = [{ key: "set-a", addedAt: "2026-12-05" }];
  const baseline = { "set-a": "2026-12-06" };
  assert.equal(buildAddedDateMap(groups, previous, "2026-12-08", "2026-12-08", baseline).get("set-a"), "2026-12-05");
});

test("falls back to migration date only when no historical date exists", () => {
  const groups = [{ key: "legacy" }];
  const previous = [{ key: "legacy" }];
  assert.equal(buildAddedDateMap(groups, previous, "2026-12-08", "2026-12-08", {}).get("legacy"), "2026-12-08");
});

test("assigns today's date only to newly added sets", () => {
  const groups = [{ key: "set-a" }, { key: "set-b" }];
  const previous = [{ key: "set-a", addedAt: "2026-11-02" }];
  const result = buildAddedDateMap(groups, previous, "2026-12-07", "2026-12-08");
  assert.equal(result.get("set-a"), "2026-11-02");
  assert.equal(result.get("set-b"), "2026-12-08");
});

test("rejects impossible dates and missing set keys", () => {
  assert.throws(() => buildAddedDateMap([{ key: "set-a" }], [], "2026-02-30", "2026-12-08"));
  assert.throws(() => buildAddedDateMap([{ key: "" }], [], "2026-12-07", "2026-12-08"));
});

test("date options are unique and ordered newest first", () => {
  const groups = [
    { key: "a", addedAt: "2026-12-01" },
    { key: "b", addedAt: "2026-12-08" },
    { key: "c", addedAt: "2026-12-01" },
    { key: "d", addedAt: "not-a-date" },
    { key: "e", addedAt: "2026-02-30" }
  ];
  assert.deepEqual(getAddedDateOptions(groups), ["2026-12-08", "2026-12-01"]);
});

test("selected date filters to exactly matching sets", () => {
  const groups = [
    { key: "a", addedAt: "2026-12-01" },
    { key: "b", addedAt: "2026-12-08" },
    { key: "c", addedAt: "2026-12-01" }
  ];
  assert.deepEqual(filterGroupsByAddedDate(groups, "2026-12-01").map(x => x.key), ["a", "c"]);
  assert.deepEqual(filterGroupsByAddedDate(groups, "all").length, 3);
});

test("newest and oldest ordering use gallery addition dates", () => {
  const groups = [
    { key: "older", addedAt: "2026-11-02" },
    { key: "newer", addedAt: "2026-12-08" },
    { key: "middle", addedAt: "2026-11-20" }
  ];
  assert.deepEqual(filterGroupsByAddedDate(groups, "all", "newest").map(x => x.key), ["newer", "middle", "older"]);
  assert.deepEqual(filterGroupsByAddedDate(groups, "all", "oldest").map(x => x.key), ["older", "middle", "newer"]);
});
