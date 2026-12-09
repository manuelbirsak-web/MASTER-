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


test("preserves added dates when alternate numeric set notation is canonicalized", () => {
  const previous = [{
    key: JSON.stringify(["sofya g", "S022B"]),
    model: "Sofya G",
    set: "S022B",
    addedAt: "2026-11-02"
  }];
  const current = [{ key: JSON.stringify(["sofya g", "022B"]), model: "Sofya G", set: "022B" }];
  const result = buildAddedDateMap(current, previous, "2026-12-08", "2026-12-09", {});
  assert.equal(result.get(current[0].key), "2026-11-02");
});

test("preserves added dates when a source-backed VIP Set is reclassified", () => {
  const previous = [{
    key: JSON.stringify(["adriana c", "014B"]),
    model: "Adriana C",
    set: "014B",
    firstItem: { label: "TokyoDoll Adriana C - VIP Set 014B - x140" },
    addedAt: "2026-10-15"
  }];
  const current = [{ key: JSON.stringify(["adriana c", "VIP 014B"]), model: "Adriana C", set: "VIP 014B" }];
  const result = buildAddedDateMap(current, previous, "2026-12-08", "2026-12-09", {});
  assert.equal(result.get(current[0].key), "2026-10-15");
});

test("keeps baseline legacy dates unknown after VIP identity reclassification", () => {
  const oldKey = JSON.stringify(["adriana c", "014B"]);
  const previous = [{
    key: oldKey,
    model: "Adriana C",
    set: "014B",
    firstItem: { label: "TokyoDoll Adriana C - VIP Set 014B - x140" },
    addedAt: "2026-11-02"
  }];
  const current = [{ key: JSON.stringify(["adriana c", "VIP 014B"]), model: "Adriana C", set: "VIP 014B" }];
  const result = buildAddedDateMap(current, previous, "2026-12-08", "2026-12-09", { [oldKey]: "2026-12-06" });
  assert.equal(result.get(current[0].key), null);
});
