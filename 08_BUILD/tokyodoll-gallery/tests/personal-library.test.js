import test from "node:test";
import assert from "node:assert/strict";
import { readPersonalLibrary, writePersonalLibrary, PERSONAL_LIBRARY_KEY } from "../src/personal-library.js";
import { setIdentityKey } from "../src/set-identity.js";

test("existing archive and official favorites migrate to one normalized set key", () => {
  const oldArchive = JSON.stringify(["(02-04-2019) Glasha A", "003", "archive"]);
  const oldOfficial = JSON.stringify(["Glasha A", "003", "tokyodoll-official-updates"]);
  const storage = {
    getItem: key => key === PERSONAL_LIBRARY_KEY ? JSON.stringify({ favorites: [oldArchive, oldOfficial] }) : null,
    setItem() {}
  };
  const result = readPersonalLibrary(storage);
  assert.deepEqual(result.favorites, [setIdentityKey({ model: "Glasha A", set: "003" })]);
});

test("writing personal library keeps migrated favorite identities stable", () => {
  let stored = "";
  const storage = { getItem: () => null, setItem: (key, value) => { stored = value; } };
  const result = writePersonalLibrary({
    favorites: [JSON.stringify(["(02-04-2019) Glasha A", "003", "archive"])],
    savedSources: []
  }, storage);
  assert.deepEqual(result.favorites, [setIdentityKey({ model: "Glasha A", set: "003" })]);
  assert.deepEqual(JSON.parse(stored).favorites, result.favorites);
});
