import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildCatalog } from "../scripts/build-catalog.js";

test("build creates every manifest chunk from the canonical catalog", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-build-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const publicDataDir = path.join(temp, "public/data");
    const items = [
      { id: "a", sourcePage: 1, model: "Model A", set: "01", originalKind: "direct-image", sourceThread: "https://source.example/thread" },
      { id: "b", sourcePage: 1, model: "Model A", set: "01", originalKind: "image-viewer" },
      { id: "c", sourcePage: 90001, catalogKind: "official-source-link", model: "Model B", set: "02" }
    ];
    await fs.writeFile(sourceFile, JSON.stringify({ schemaVersion: 1, items }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null });
    assert.equal(result.writtenItems, 3);
    assert.equal(result.pageCount, 2);
    const manifest = JSON.parse(await fs.readFile(path.join(publicDataDir, "catalog.json"), "utf8"));
    assert.deepEqual(manifest.pageFiles, ["pages/page-00001.json", "pages/page-90001.json"]);
    assert.equal(manifest.itemCount, 3);
    assert.equal(manifest.indexFile, "set-index.json");
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, manifest.indexFile), "utf8"));
    assert.equal(index.groups.length, 2);
    assert.equal(index.unclassifiedCount, 0);
    const archive = index.groups.find(group => group.model === "Model A");
    assert.equal(archive.count, 2);
    assert.deepEqual(archive.pageFiles, ["pages/page-00001.json"]);
    assert.ok(archive.searchText.includes("model a"));
    for (const relative of manifest.pageFiles) {
      const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, relative), "utf8"));
      assert.ok(Array.isArray(chunk.items) && chunk.items.length > 0);
    }
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("build excludes non-target source posts and indexes model-only collections separately", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-classification-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const publicDataDir = path.join(temp, "public/data");
    const items = [
      { id: "set-1", sourcePage: 1, model: "Model A", set: "01", originalKind: "direct-image" },
      { id: "collection-1", sourcePage: 1, model: "Adriana C", set: null, sourceClassification: "model-only-collection", sourceCollectionLabel: "210 images", extractionStatus: "classified-model-only", originalKind: "image-viewer" },
      { id: "excluded-1", sourcePage: 1, sourceClassification: "non-target", catalogKind: "non-tokyodoll-source", extractionStatus: "excluded", originalKind: "image-viewer" }
    ];
    await fs.writeFile(sourceFile, JSON.stringify({ schemaVersion: 1, items }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null });
    assert.equal(result.writtenItems, 2);
    assert.equal(result.excludedNonTargetItems, 1);
    const manifest = JSON.parse(await fs.readFile(path.join(publicDataDir, "catalog.json"), "utf8"));
    assert.equal(manifest.itemCount, 2);
    assert.equal(manifest.excludedNonTargetItemCount, 1);
    assert.equal(manifest.collectionOnlyItemCount, 1);
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    assert.equal(index.unclassifiedCount, 0);
    assert.equal(index.collectionOnlyCount, 1);
    const collection = index.groups.find(group => group.collectionOnly);
    assert.equal(collection.model, "Adriana C");
    assert.equal(collection.set, null);
    assert.equal(collection.collectionLabel, "210 images");
    const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, "pages/page-00001.json"), "utf8"));
    assert.deepEqual(chunk.items.map(item => item.id), ["set-1", "collection-1"]);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("build refuses to overwrite output from an empty catalog", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-empty-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    await fs.writeFile(sourceFile, JSON.stringify({ items: [] }));
    await assert.rejects(buildCatalog({ sourceFile, publicDataDir: path.join(temp, "public/data"), officialUpdatesFile: null, viperGirlsFile: null }), /refusing to publish an empty gallery/);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("build appends unique official metadata-only updates without changing the archive", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-official-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const officialUpdatesFile = path.join(temp, "official-updates.json");
    const publicDataDir = path.join(temp, "public/data");
    const existing = { id: "tokyodoll-official-04267", sourcePage: 90001, catalogKind: "official-source-link" };
    const addition = {
      id: "tokyodoll-official-04276", sourcePage: 90001, model: "Yeva P", set: "007",
      catalogKind: "official-source-link", originalKind: "official-sample-page",
      sourceId: "tokyodoll-official-updates", thumbnailUrl: null,
      originalUrl: "https://www.tokyodoll.tv/sample_04276.html"
    };
    const thumbnailAddition = {
      id: "tokyodoll-official-04277", sourcePage: 90001, model: "Glasha A", set: "004",
      catalogKind: "official-source-link", originalKind: "official-sample-page",
      sourceId: "tokyodoll-official-updates",
      thumbnailUrl: "https://www.tokyodoll.tv/thumb/p_vip_glashaa004.jpg",
      originalUrl: "https://www.tokyodoll.tv/sample_04277.html"
    };
    await fs.writeFile(sourceFile, JSON.stringify({ items: [existing] }));
    await fs.writeFile(officialUpdatesFile, JSON.stringify({ items: [existing, addition, thumbnailAddition] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile, viperGirlsFile: null });
    assert.equal(result.addedOfficialItems, 2);
    assert.equal(result.writtenItems, 3);
    const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, "pages/page-90001.json"), "utf8"));
    assert.deepEqual(chunk.items.map(item => item.id), ["tokyodoll-official-04267", "tokyodoll-official-04276", "tokyodoll-official-04277"]);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("build adds ViperGirls metadata-only source-post references without merging them into archive sets", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-viper-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const viperGirlsFile = path.join(temp, "vipergirls-sets.json");
    const publicDataDir = path.join(temp, "public/data");
    const reference = {
      id: "vg-2186897-1", sourceId: "vipergirls-additional",
      sourceThread: "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection",
      sourcePage: 200001, sourcePost: "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection?p=18449708#post18449708",
      sourcePageUrl: "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection",
      postId: "1", model: "Milana R", set: "1A", label: "Milana R - Set 1A",
      thumbnailUrl: null, originalUrl: "https://vipergirls.to/threads/2186897-Tokyo-Doll-Collection?p=18449708#post18449708",
      originalKind: "source-post", resolutionStatus: "forum-post-link",
      catalogKind: "source-post-link", extractionStatus: "parsed"
    };
    await fs.writeFile(sourceFile, JSON.stringify({ items: [{ id: "archive", sourcePage: 1, model: "Milana R", set: "1A" }] }));
    await fs.writeFile(viperGirlsFile, JSON.stringify({ metadataOnly: true, sourceId: "vipergirls-additional", items: [reference] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile });
    assert.equal(result.writtenItems, 2);
    assert.equal(result.manifest.viperGirlsSourcePostCount, 1);
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    assert.equal(index.groups.length, 2);
    assert.ok(index.groups.some(group => group.sourceLinkKind === "source-post-link"));
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});
