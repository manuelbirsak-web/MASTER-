import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SOURCE_DIRECTORY } from "./source-directory.js";

test("source directory contains the requested ViperGirls and official source entry points", () => {
  const ids = SOURCE_DIRECTORY.map(source => source.id);
  assert.ok(ids.includes("vipergirls-additional"));
  assert.ok(ids.includes("tokyodoll-official-updates"));
  assert.equal(ids.some(id => /models-heaven/i.test(id)), false);
});

test("ViperGirls source-directory count matches the checked-in metadata records", async () => {
  const data = JSON.parse(await readFile(new URL("../data/vipergirls-sets.json", import.meta.url), "utf8"));
  const source = SOURCE_DIRECTORY.find(item => item.id === "vipergirls-additional");
  assert.ok(source.status.includes(data.items.length + " setverwijzingen"));
});

test("source directory contains only HTTPS links and valid labels", () => {
  for (const source of SOURCE_DIRECTORY) {
    assert.equal(new URL(source.href).protocol, "https:");
    assert.ok(source.name.trim().length > 0);
    assert.ok(source.status.trim().length > 0);
  }
});

test("excluded TeensBay source is not exposed in the gallery navigation", () => {
  assert.equal(SOURCE_DIRECTORY.some(source => /teensbay/i.test(source.href + " " + source.name)), false);
});
