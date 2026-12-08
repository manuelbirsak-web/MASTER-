import test from "node:test";
import assert from "node:assert/strict";
import { buildAddedDateMap, filterGroupsByAddedDate, getAddedDateOptions } from "../src/gallery-added-date.js";

test("preserves previously registered dates on rebuild", () => {
  const result = buildAddedDateMap([{key:"a"},{key:"b"}], [{key:"a",addedAt:"2026-11-02"}], "2026-12-08", "2026-12-09", {});
  assert.equal(result.get("a"), "2026-11-02");
  assert.equal(result.get("b"), "2026-12-09");
});

test("uses a documented baseline for existing sets without a previous index", () => {
  const result = buildAddedDateMap([{key:"a"}], [], "2026-12-08", "2026-12-09", {a:"2026-12-06"});
  assert.equal(result.get("a"), "2026-12-06");
});

test("uses migration date for a legacy set already present but lacking addedAt", () => {
  const result = buildAddedDateMap([{key:"a"}], [{key:"a"}], "2026-12-08", "2026-12-09", {});
  assert.equal(result.get("a"), "2026-12-08");
});

test("rejects invalid date values and invalid ISO calendar dates", () => {
  assert.throws(() => buildAddedDateMap([{key:"a"}], [], "not-a-date", "2026-12-09"));
  assert.throws(() => buildAddedDateMap([{key:"a"}], [], "2026-02-30", "2026-12-09"));
});

test("offers newest available dates first and filters a single selected date", () => {
  const groups=[{key:"a",addedAt:"2026-12-06"},{key:"b",addedAt:"2026-12-08"},{key:"c",addedAt:"2026-12-06"}];
  assert.deepEqual(getAddedDateOptions(groups),["2026-12-08","2026-12-06"]);
  assert.deepEqual(filterGroupsByAddedDate(groups,"2026-12-06").map(x=>x.key),["a","c"]);
});
