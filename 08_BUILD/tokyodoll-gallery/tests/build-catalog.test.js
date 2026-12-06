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
      { id: "a", sourcePage: 1, model: "Model A", set: "01", originalKind: "direct-image", thumbnailUrl: "https://image.imx.to/u/t/a.jpg", originalUrl: "https://imx.to/u/i/a.jpg", sourceThread: "https://source.example/thread" },
      { id: "b", sourcePage: 1, model: "Model A", set: "01", originalKind: "image-viewer", thumbnailUrl: "https://image.imx.to/u/t/b.jpg", originalUrl: "https://imx.to/i/b" },
      { id: "c", sourcePage: 90001, catalogKind: "official-source-link", model: "Model B", set: "02" }
    ];
    await fs.writeFile(sourceFile, JSON.stringify({ schemaVersion: 1, items }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null, fullViperGirlsFile: null, approvalsFile: null });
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
      { id: "set-1", sourcePage: 1, model: "Model A", set: "01", originalKind: "direct-image", thumbnailUrl: "https://image.imx.to/u/t/set1.jpg", originalUrl: "https://imx.to/u/i/set1.jpg" },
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
    await assert.rejects(buildCatalog({ sourceFile, publicDataDir: path.join(temp, "public/data"), officialUpdatesFile: null, viperGirlsFile: null, fullViperGirlsFile: null, approvalsFile: null }), /refusing to publish an empty gallery/);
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
    await fs.writeFile(sourceFile, JSON.stringify({ items: [existing] }));
    await fs.writeFile(officialUpdatesFile, JSON.stringify({ items: [existing, addition] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile, viperGirlsFile: null, fullViperGirlsFile: null, approvalsFile: null });
    assert.equal(result.addedOfficialItems, 1);
    assert.equal(result.writtenItems, 2);
    const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, "pages/page-90001.json"), "utf8"));
    assert.deepEqual(chunk.items.map(item => item.id), ["tokyodoll-official-04267", "tokyodoll-official-04276"]);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("build merges ViperGirls source-post metadata into the matching normalized archive set", async () => {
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
    await fs.writeFile(sourceFile, JSON.stringify({ items: [{ id: "archive", sourcePage: 1, model: "Milana R", set: "1A", originalKind: "direct-image", thumbnailUrl: "https://image.imx.to/u/t/archive.jpg", originalUrl: "https://imx.to/u/i/archive.jpg" }] }));
    await fs.writeFile(viperGirlsFile, JSON.stringify({ metadataOnly: true, sourceId: "vipergirls-additional", items: [reference] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile, fullViperGirlsFile: null, approvalsFile: null });
    assert.equal(result.writtenItems, 2);
    assert.equal(result.manifest.viperGirlsSourcePostCount, 1);
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    assert.equal(index.groups.length, 1);
    assert.equal(index.groups[0].sourceLinkKind, "source-post-link");
    assert.equal(index.groups[0].count, 1);
    assert.equal(index.groups[0].sourceOnly, false);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});


test("build imports validated public IMX full-set images and marks completeness", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-fullset-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const fullViperGirlsFile = path.join(temp, "vipergirls-fullsets.json");
    const publicDataDir = path.join(temp, "public/data");
    const thread = "https://vipergirls.to/threads/8222657-Mila-Azul-Ekaterina-Volkova";
    const item = {
      id: "vipergirls-mila-a-002-135734089-001",
      sourceId: "vipergirls-mila-a-002",
      sourceThread: thread,
      sourcePost: thread + "?p=135734089#post135734089",
      sourcePageUrl: thread,
      postId: "135734089",
      sourcePage: 1004,
      model: "Mila A",
      set: "002",
      label: "TokyoDoll Mila A - Set 002",
      thumbnailUrl: "https://image.imx.to/u/t/2023/06/03/abc123.jpg",
      originalUrl: "https://imx.to/i/abc123",
      originalKind: "image-viewer",
      resolutionStatus: "viewer-link-unresolved",
      sourceHost: "imx.to",
      catalogKind: "fullset-image",
      extractionStatus: "parsed",
      completeSet: true,
      previewOnly: false
    };
    await fs.writeFile(sourceFile, JSON.stringify({ items: [{ id: "archive-mila", sourcePage: 1, model: "Mila A", set: "002", originalKind: "direct-image", thumbnailUrl: "https://image.imx.to/u/t/archive-mila.jpg", originalUrl: "https://imx.to/u/i/archive-mila.jpg" }] }));
    await fs.writeFile(fullViperGirlsFile, JSON.stringify({ items: [item] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null, fullViperGirlsFile, approvalsFile: null });
    assert.equal(result.addedFullViperGirlsItems, 1);
    assert.equal(result.manifest.fullViperGirlsImageCount, 1);
    assert.equal(result.supersededPhotoRecordCount, 1);
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    assert.equal(index.groups.length, 1);
    assert.equal(index.groups[0].count, 1);
    assert.equal(index.groups[0].completeness, "complete");
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("build removes exact duplicate original URLs per set and retains duplicate provenance", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-dedupe-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const publicDataDir = path.join(temp, "public/data");
    const shared = "https://imx.to/u/i/2022/08/19/shared001.jpeg";
    const records = [
      { id: "image-a", sourcePage: 1, model: "Model A", set: "01", originalKind: "direct-image", thumbnailUrl: "https://image.imx.to/u/t/2022/08/19/shared001.jpeg", originalUrl: shared },
      { id: "image-b", sourcePage: 2, model: "(02-04-2019) Model A", set: "01", originalKind: "direct-image", thumbnailUrl: "https://image.imx.to/u/t/2022/08/19/shared001.jpeg", originalUrl: shared }
    ];
    await fs.writeFile(sourceFile, JSON.stringify({ items: records }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null, fullViperGirlsFile: null, approvalsFile: null });
    assert.equal(result.duplicatePhotoRecordCount, 1);
    assert.equal(result.writtenItems, 1);
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    assert.equal(index.groups.length, 1);
    assert.equal(index.groups[0].count, 1);
    const page = JSON.parse(await fs.readFile(path.join(publicDataDir, "pages/page-00001.json"), "utf8"));
    assert.equal(page.items[0].duplicateRecords.length, 1);
    assert.equal(page.items[0].duplicateRecords[0].id, "image-b");
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});
