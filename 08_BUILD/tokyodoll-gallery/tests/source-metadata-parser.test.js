import test from "node:test";
import assert from "node:assert/strict";
import { isTokyoDollSourceTitle, parseSourceTitle } from "../crawler/source-metadata-parser.js";

test("recognizes only TokyoDoll source titles, including replies", () => {
  assert.equal(isTokyoDollSourceTitle("TokyoDoll Adriana C - Set 013"), true);
  assert.equal(isTokyoDollSourceTitle("Re: TokyoDoll Adriana C - Set 013"), true);
  assert.equal(isTokyoDollSourceTitle("Tokyo-Hot Ayaka Nakai e1141"), false);
  assert.equal(isTokyoDollSourceTitle("Tokyo Doll my collection"), false);
});

test("parses dated VIP Set title while retaining the date in the model label", () => {
  assert.deepEqual(parseSourceTitle("TokyoDoll (07-30-2017) Rufina T VIP Set 011 83471345"), {
    model: "(07-30-2017) Rufina T", set: "VIP 011",
    sourceTitle: "TokyoDoll (07-30-2017) Rufina T VIP Set 011 83471345"
  });
});

test("normalizes model prefixes before set metadata", () => {
  const result = parseSourceTitle("TokyoDoll Angelina T - 140 pics - 3600px - Set 001 (23-05-2019)");
  assert.equal(result.model, "Angelina T");
  assert.equal(result.set, "001");
});

test("preserves set suffix letters and VIP set identifiers", () => {
  assert.equal(parseSourceTitle("TokyoDoll Rufina T - Set 004 B (x240)").set, "004B");
  assert.equal(parseSourceTitle("TokyoDoll Milana R - Set VIP 004 - x210").set, "VIP 004");
});

test("parses standard set metadata with release details after the set number", () => {
  const result = parseSourceTitle("TokyoDoll Adriana C - Set 013 - x210 - 3600px - Jun 14, 2019");
  assert.equal(result.model, "Adriana C");
  assert.equal(result.set, "013");
});

test("preserves VIP-only set identifiers", () => {
  assert.equal(parseSourceTitle("TokyoDoll Adriana C - VIP 001a - x115").set, "VIP 001A");
  assert.equal(parseSourceTitle("TokyoDoll Ivanna L - Set VIP 008B - x150").set, "VIP 008B");
});

test("parses named collection sets", () => {
  assert.equal(parseSourceTitle("TokyoDoll Mila A & Svetlana K - New Year Special 2022A - x130").set, "New Year Special 2022A");
  assert.equal(parseSourceTitle("TokyoDoll Svetlana K - Christmas 2019B").set, "Christmas 2019B");
});

test("parses bare set code before image-count metadata", () => {
  const result = parseSourceTitle("TokyoDoll Anna C - 006 - 130 Pics 3600x2400 - 20200205");
  assert.equal(result.model, "Anna C");
  assert.equal(result.set, "006");
});

test("parses legacy shorthand set codes", () => {
  assert.equal(parseSourceTitle("TokyoDoll Glasha A S017 x120").set, "S017");
  assert.equal(parseSourceTitle("TokyoDoll Beghe B 004").set, "004");
  assert.equal(parseSourceTitle("TokyoDoll Milana R VIP 01").set, "VIP 01");
});

test("parses reply titles that preserve the original set metadata", () => {
  const result = parseSourceTitle("Re: TokyoDoll Adriana C - Set 024A - x100");
  assert.equal(result.model, "Adriana C");
  assert.equal(result.set, "024A");
});

test("retains model-only metadata without inventing a set", () => {
  assert.deepEqual(parseSourceTitle("TokyoDoll Adriana C - 210 images"), {
    model: "Adriana C", set: null, sourceTitle: "TokyoDoll Adriana C - 210 images"
  });
});

test("rejects unrelated source posts and thread-level replies", () => {
  assert.equal(parseSourceTitle("Tokyo-Hot Ayaka Nakai e1141"), null);
  assert.equal(parseSourceTitle("Re: Tokyo Doll my collection"), null);
});


test("preserves VIP identity in both VIP Set and Set VIP title notations", () => {
  assert.equal(parseSourceTitle("TokyoDoll Adriana C - VIP Set 014B - x140").set, "VIP 014B");
  assert.equal(parseSourceTitle("TokyoDoll Ivanna L - Set VIP 008B - x150").set, "VIP 008B");
});

test("parses shorthand S-number notation for later canonical normalization", () => {
  assert.equal(parseSourceTitle("TokyoDoll Sofya G S022B x100").set, "S022B");
});


test("removes numeric source prefix before a model name", () => {
  const result = parseSourceTitle("Tokyodoll 0424 Aksana K Set 007 (x100)");
  assert.equal(result.model, "Aksana K");
  assert.equal(result.set, "007");
});
