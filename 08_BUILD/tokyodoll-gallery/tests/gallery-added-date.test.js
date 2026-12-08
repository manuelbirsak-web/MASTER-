import test from "node:test";
import assert from "node:assert/strict";
import { buildAddedDateMap, filterGroupsByAddedDate, getAddedDateOptions } from "../src/gallery-added-date.js";

test("preserves genuine previously registered dates on rebuild", () => {
  const result = buildAddedDateMap([{key:"a"},{key:"b"}], [{key:"a",addedAt:"2026-11-02"}], "2026-12-08", "2026-12-09", {});
  assert.equal(result.get("a"), "2026-11-02");
  assert.equal(result.get("b"), "2026-12-09");
});

test("does not mistake the first repository snapshot date for the gallery addition date", () => {
  const result = buildAddedDateMap([{key:"a"}], [], "2026-12-08", "2026-12-09", {a:"2026-12-06"});
  assert.equal(result.get("a"), null);
});

test("keeps legacy sets with unverified migration dates as unknown", () => {
  const result = buildAddedDateMap([{key:"a"}], [{key:"a",addedAt:"2026-12-08"}], "2026-12-08", "2026-12-09", {a:"2026-12-06"});
  assert.equal(result.get("a"), null);
});

test("keeps an unknown legacy date unknown across rebuilds", () => {
  const result = buildAddedDateMap([{key:"a"}], [{key:"a",addedAt:null}], "2026-12-08", "2026-12-09", {});
  assert.equal(result.get("a"), null);
});

test("rejects invalid date values and invalid ISO calendar dates", () => {
  assert.throws(() => buildAddedDateMap([{key:"a"}], [], "not-a-date", "2026-12-09"));
  assert.throws(() => buildAddedDateMap([{key:"a"}], [], "2026-02-30", "2026-12-09"));
});

test("offers unknown and newest verified dates, and filters each correctly", () => {
  const groups=[{key:"a",addedAt:null},{key:"b",addedAt:"2026-12-09"},{key:"c",addedAt:"2026-12-06"}];
  assert.deepEqual(getAddedDateOptions(groups),["unknown","2026-12-09","2026-12-06"]);
  assert.deepEqual(filterGroupsByAddedDate(groups,"unknown").map(x=>x.key),["a"]);
  assert.deepEqual(filterGroupsByAddedDate(groups,"2026-12-06").map(x=>x.key),["c"]);
});
