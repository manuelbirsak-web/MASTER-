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
      { id: "a", sourcePage: 1, model: "Model A", set: "01", originalKind: "direct-image", thumbnailUrl: "https://image.example/a-thumb.jpg", originalUrl: "https://image.example/a.jpg", sourceThread: "https://source.example/thread" },
      { id: "b", sourcePage: 1, model: "Model A", set: "01", originalKind: "image-viewer", thumbnailUrl: "https://image.example/b-thumb.jpg", originalUrl: "https://image.example/viewer/b" },
      { id: "c", sourcePage: 90001, catalogKind: "official-source-link", model: "Model B", set: "02" }
    ];
    await fs.writeFile(sourceFile, JSON.stringify({ schemaVersion: 1, items }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null, fullViperGirlsFile: null });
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
    await fs.writeFile(sourceFile, JSON.stringify({ items: [existing] }));
    await fs.writeFile(officialUpdatesFile, JSON.stringify({ items: [existing, addition] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile, viperGirlsFile: null, fullViperGirlsFile: null });
    assert.equal(result.addedOfficialItems, 1);
    assert.equal(result.writtenItems, 2);
    const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, "pages/page-90001.json"), "utf8"));
    assert.deepEqual(chunk.items.map(item => item.id), ["tokyodoll-official-04267", "tokyodoll-official-04276"]);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("build groups metadata-only ViperGirls references by normalized set identity", async () => {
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
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile, fullViperGirlsFile: null });
    assert.equal(result.writtenItems, 2);
    assert.equal(result.manifest.viperGirlsSourcePostCount, 1);
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    assert.equal(index.groups.length, 1);
    assert.ok(index.groups.some(group => group.sourceLinkKind === "source-post-link" && group.sourceOnly));
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});


test("official updates attach to matching date-prefixed archive photos", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-set-merge-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const officialUpdatesFile = path.join(temp, "official-updates.json");
    const publicDataDir = path.join(temp, "public/data");
    const archive = [1, 2].map(n => ({
      id: "archive-" + n, sourcePage: 21, model: "(02-04-2019) Glasha A", set: "003",
      originalKind: "direct-image", thumbnailUrl: `https://image.example/${n}-thumb.jpg`,
      originalUrl: `https://image.example/${n}.jpg`, label: "Glasha A - Set 003"
    }));
    const official = {
      id: "tokyodoll-official-04209", sourcePage: 90001, model: "Glasha A", set: "003",
      catalogKind: "official-source-link", originalKind: "official-sample-page",
      sourceId: "tokyodoll-official-updates", thumbnailUrl: null,
      originalUrl: "https://www.tokyodoll.tv/sample_04209.html"
    };
    await fs.writeFile(sourceFile, JSON.stringify({ items: archive }));
    await fs.writeFile(officialUpdatesFile, JSON.stringify({ items: [official] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile, viperGirlsFile: null, fullViperGirlsFile: null });
    assert.equal(result.writtenItems, 3);
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    assert.equal(index.groups.length, 1);
    assert.equal(index.groups[0].collectionType, "new");
    assert.equal(index.groups[0].count, 2);
    assert.equal(index.groups[0].sourceOnly, false);
    assert.equal(index.groups[0].model, "Glasha A");
    assert.match(index.groups[0].firstItem.thumbnailUrl, /1-thumb/);
    assert.deepEqual(index.groups[0].pageFiles, ["pages/page-00021.json"]);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("full ViperGirls image records are validated and published as direct thumbnails", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-vg-fullset-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const fullViperGirlsFile = path.join(temp, "vipergirls-fullsets.json");
    const publicDataDir = path.join(temp, "public/data");
    const archive = {
      id: "archive", sourcePage: 1, model: "Archive Model", set: "01",
      originalKind: "direct-image", thumbnailUrl: "https://image.example/a-thumb.jpg",
      originalUrl: "https://image.example/a.jpg"
    };
    const fullImage = {
      id: "vipergirls-ziliya-c-002-46774230-001", sourceId: "vipergirls-ziliya-c-002",
      sourceThread: "https://vipergirls.to/threads/4513943-TokyoDoll-tv-Ziliya-C-Set-002",
      sourcePage: 1002, sourcePost: "https://vipergirls.to/threads/4513943-TokyoDoll-tv-Ziliya-C-Set-002?p=46774230#post46774230",
      sourcePageUrl: "https://vipergirls.to/threads/4513943-TokyoDoll-tv-Ziliya-C-Set-002",
      postId: "46774230", model: "Ziliya C", set: "002",
      thumbnailUrl: "https://t29.pixhost.cc/thumbs/306/100887937_ziliy-c_001.jpg",
      originalUrl: "https://pixhost.cc/show/306/100887937_ziliyac_001.jpg",
      originalKind: "direct-image", resolutionStatus: "direct-link-confirmed",
      sourceHost: "pixhost.cc", extractionStatus: "parsed", catalogKind: "fullset-image"
    };
    await fs.writeFile(sourceFile, JSON.stringify({ items: [archive] }));
    await fs.writeFile(fullViperGirlsFile, JSON.stringify({ schemaVersion: 1, kind: "vipergirls-fullsets", items: [fullImage] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null, fullViperGirlsFile });
    assert.equal(result.addedFullViperGirlsItems, 1);
    assert.equal(result.manifest.fullViperGirlsImageCount, 1);
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    const group = index.groups.find(item => item.model === "Ziliya C" && item.set === "002");
    assert.equal(group.count, 1);
    assert.deepEqual(group.pageFiles, ["pages/page-01002.json"]);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});


test("exact duplicate image URLs are removed within a set and provenance is retained", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-dedupe-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const publicDataDir = path.join(temp, "public/data");
    const shared = "https://imx.to/u/i/2022/08/19/shared001.jpeg";
    const records = [
      { id: "image-a", sourcePage: 1, model: "Model A", set: "01", originalKind: "direct-image", thumbnailUrl: "https://image.imx.to/u/t/2022/08/19/shared001.jpeg", originalUrl: shared, sourcePost: "https://vipergirls.to/threads/1?p=100#post100" },
      { id: "image-b", sourcePage: 2, model: "(02-04-2019) Model A", set: "01", originalKind: "direct-image", thumbnailUrl: "https://image.imx.to/u/t/2022/08/19/shared001.jpeg", originalUrl: shared, sourcePost: "https://vipergirls.to/threads/2?p=200#post200" }
    ];
    await fs.writeFile(sourceFile, JSON.stringify({ items: records }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null, fullViperGirlsFile: null });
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


test("official updates retain only validated public TOKYODOLL sample thumbnails", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-official-thumbnail-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const officialUpdatesFile = path.join(temp, "official-updates.json");
    const publicDataDir = path.join(temp, "public/data");
    const archive = {
      id: "archive-glasha-004", sourcePage: 1, model: "Glasha A", set: "004",
      originalKind: "direct-image", thumbnailUrl: "https://image.example/archive-thumb.jpg",
      originalUrl: "https://image.example/archive.jpg"
    };
    const official = {
      id: "tokyodoll-official-04277", sourcePage: 90001, model: "Glasha A", set: "004",
      catalogKind: "official-source-link", originalKind: "official-sample-page",
      sourceId: "tokyodoll-official-updates",
      thumbnailUrl: "https://www.tokyodoll.tv/sample/VIP_GlashaA004.jpg",
      originalUrl: "https://www.tokyodoll.tv/sample_04277.html"
    };
    await fs.writeFile(sourceFile, JSON.stringify({ items: [archive] }));
    await fs.writeFile(officialUpdatesFile, JSON.stringify({ items: [official] }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile, viperGirlsFile: null, fullViperGirlsFile: null });
    assert.equal(result.addedOfficialItems, 1);
    const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, "pages/page-90001.json"), "utf8"));
    assert.equal(chunk.items[0].thumbnailUrl, official.thumbnailUrl);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("official update thumbnails from unregistered hosts fail validation", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-official-thumbnail-host-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const officialUpdatesFile = path.join(temp, "official-updates.json");
    const publicDataDir = path.join(temp, "public/data");
    const official = {
      id: "tokyodoll-official-unsafe", sourcePage: 90001, model: "Glasha A", set: "004",
      catalogKind: "official-source-link", originalKind: "official-sample-page",
      sourceId: "tokyodoll-official-updates",
      thumbnailUrl: "https://images.example/sample/VIP_GlashaA004.jpg",
      originalUrl: "https://www.tokyodoll.tv/sample_04277.html"
    };
    await fs.writeFile(sourceFile, JSON.stringify({ items: [{ id: "archive", sourcePage: 1, model: "Archive", set: "01" }] }));
    await fs.writeFile(officialUpdatesFile, JSON.stringify({ items: [official] }));
    await assert.rejects(
      buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile, viperGirlsFile: null, fullViperGirlsFile: null }),
      /Official update entry failed metadata-only source validation/
    );
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});


test("build reclassifies VIP Set titles and merges alternate set number identities", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-vip-identity-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const publicDataDir = path.join(temp, "public/data");
    const sameImage = "https://image.example/sofyag-022b.jpg";
    const items = [
      { id: "vip-a", sourcePage: 1, model: "Adriana C", set: "014A", label: "TokyoDoll Adriana C - VIP Set 014A - x1", originalKind: "direct-image", thumbnailUrl: "https://image.example/vip-a-thumb.jpg", originalUrl: "https://image.example/vip-a.jpg" },
      { id: "vip-b", sourcePage: 1, model: "Adriana C", set: "014B", label: "TokyoDoll Adriana C - VIP Set 014B - x1", originalKind: "direct-image", thumbnailUrl: "https://image.example/vip-b-thumb.jpg", originalUrl: "https://image.example/vip-b.jpg" },
      { id: "s-code", sourcePage: 2, model: "Sofya G", set: "S022B", label: "TokyoDoll Sofya G S022B x1", originalKind: "direct-image", thumbnailUrl: "https://image.example/sofyag-thumb.jpg", originalUrl: sameImage },
      { id: "numeric-code", sourcePage: 2, model: "Sofya G", set: "022B", label: "TokyoDoll Sofya G - Set 022B - x1", originalKind: "direct-image", thumbnailUrl: "https://image.example/sofyag-thumb-2.jpg", originalUrl: sameImage }
    ];
    await fs.writeFile(sourceFile, JSON.stringify({ schemaVersion: 1, items }));
    const result = await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile: null, fullViperGirlsFile: null });
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    assert.equal(result.writtenItems, 3);
    assert.equal(result.duplicatePhotoRecordCount, 1);
    assert.ok(index.groups.some(group => group.model === "Adriana C" && group.set === "VIP 014A" && group.count === 1));
    assert.ok(index.groups.some(group => group.model === "Adriana C" && group.set === "VIP 014B" && group.count === 1));
    assert.ok(index.groups.some(group => group.model === "Sofya G" && group.set === "022B" && group.count === 1));
    assert.equal(index.groups.filter(group => group.model === "Sofya G").length, 1);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});


test("imports a legacy source post as an explicitly missing source-only set", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "tokyodoll-legacy-source-post-"));
  try {
    const sourceFile = path.join(temp, "catalog.json");
    const viperGirlsFile = path.join(temp, "vipergirls-sets.json");
    const publicDataDir = path.join(temp, "public/data");
    const thread = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/";
    const post = thread + "?p=102150201&viewfull=1#post102150201";
    const sourcePost = {
      id: "vg-6853166-102150201",
      sourceId: "vipergirls-additional",
      sourceThread: thread,
      sourcePage: 4,
      sourcePost: post,
      sourcePageUrl: thread + "?page=4",
      postId: "102150201",
      model: "Elizabeta V",
      set: "005B",
      label: "TokyoDoll Elizabeta V - Set 005B - x100",
      expectedPhotoCount: 100,
      thumbnailUrl: null,
      originalUrl: post,
      originalKind: "source-post",
      resolutionStatus: "forum-post-link",
      catalogKind: "source-post-link",
      extractionStatus: "parsed"
    };
    const existingPhoto = {
      id: "existing-photo",
      sourcePage: 1,
      model: "Model X",
      set: "001",
      originalKind: "direct-image",
      thumbnailUrl: "https://image.example/model-x-thumb.jpg",
      originalUrl: "https://image.example/model-x.jpg"
    };
    await fs.writeFile(sourceFile, JSON.stringify({ schemaVersion: 1, items: [existingPhoto] }));
    await fs.writeFile(viperGirlsFile, JSON.stringify({
      schemaVersion: 1,
      sourceId: "vipergirls-additional",
      sourceThreads: [thread],
      sourcePageCount: 39,
      metadataOnly: true,
      items: [sourcePost]
    }));
    await buildCatalog({ sourceFile, publicDataDir, officialUpdatesFile: null, viperGirlsFile, fullViperGirlsFile: null });
    const index = JSON.parse(await fs.readFile(path.join(publicDataDir, "set-index.json"), "utf8"));
    const group = index.groups.find(item => item.model === "Elizabeta V" && item.set === "005B");
    assert.ok(group);
    assert.equal(group.count, 0);
    assert.equal(group.sourceOnly, true);
    assert.equal(group.sourceLinkKind, "source-post-link");
    assert.equal(group.expectedPhotoCount, 100);
    assert.equal(group.completeness, "missing");
    assert.equal(group.sourceUrl, post);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});
