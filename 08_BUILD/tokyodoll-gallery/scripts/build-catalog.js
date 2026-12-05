import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function atomicJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(value) + "\n", "utf8");
  await fs.rename(temp, file);
}

export async function buildCatalog({
  sourceFile = path.join(ROOT, "data/catalog.json"),
  publicDataDir = path.join(ROOT, "public/data"),
  officialUpdatesFile = path.join(ROOT, "data/official-updates.json")
} = {}) {
  const raw = JSON.parse(await fs.readFile(sourceFile, "utf8"));
  if (!raw || !Array.isArray(raw.items) || raw.items.length === 0) {
    throw new Error("Canonical catalog is missing or has no items; refusing to publish an empty gallery.");
  }

  // Add verified official metadata-only links without modifying the large canonical archive.
  let officialItems = [];
  if (officialUpdatesFile) {
    try {
      const official = JSON.parse(await fs.readFile(officialUpdatesFile, "utf8"));
      if (!Array.isArray(official.items)) throw new Error("Official updates file must contain an items array.");
      officialItems = official.items;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  const existingIds = new Set(raw.items.map(item => item.id));
  const additions = officialItems.filter(item => {
    if (!item.id || existingIds.has(item.id)) return false;
    if (item.catalogKind !== "official-source-link" || item.originalKind !== "official-sample-page" || item.sourceId !== "tokyodoll-official-updates" || item.thumbnailUrl !== null || !/^https:\\/\\/www\\.tokyodoll\\.tv\\/sample_\\d+\\.html$/.test(item.originalUrl || "")) {
      throw new Error("Official update entry failed metadata-only source validation.");
    }
    existingIds.add(item.id);
    return true;
  });
  const items = [...raw.items, ...additions];

  const grouped = new Map();
  for (const item of items) {
    const page = Number(item.sourcePage);
    if (!Number.isInteger(page) || page < 1 || page > 100000) {
      throw new Error(`Catalog item ${item.id || "(without id)"} has an invalid sourcePage.`);
    }
    if (!grouped.has(page)) grouped.set(page, []);
    grouped.get(page).push(item);
  }

  const pagesDir = path.join(publicDataDir, "pages");
  await fs.mkdir(pagesDir, { recursive: true });
  // Remove only generated page chunks, leaving unrelated files untouched.
  for (const name of await fs.readdir(pagesDir)) {
    if (/^page-\d{5}\.json$/.test(name)) await fs.rm(path.join(pagesDir, name));
  }

  const pageFiles = [];
  let writtenItems = 0;
  for (const [page, items] of [...grouped.entries()].sort((a, b) => a[0] - b[0])) {
    const filename = `page-${String(page).padStart(5, "0")}.json`;
    await atomicJson(path.join(pagesDir, filename), { schemaVersion: 1, sourcePage: page, items });
    pageFiles.push(`pages/${filename}`);
    writtenItems += items.length;
  }
  if (writtenItems !== raw.items.length || pageFiles.length === 0) {
    throw new Error("Catalog chunk validation failed; refusing to publish an incomplete manifest.");
  }

  const manifest = {
    schemaVersion: 1,
    sourceThread: raw.sourceThread || items.find(item => item.sourceThread)?.sourceThread || null,
    sourceThreads: [...new Set([...(raw.sourceThreads || []), ...items.map(item => item.sourceThread).filter(Boolean)])],
    generatedAt: raw.updatedAt || raw.generatedAt || new Date().toISOString(),
    itemCount: items.length,
    directImageCount: items.filter(item => item.originalKind === "direct-image").length,
    viewerLinkCount: items.filter(item => item.originalKind === "image-viewer").length,
    modelCount: new Set(items.map(item => item.model).filter(Boolean)).size,
    setCount: new Set(items.map(item => item.set).filter(Boolean)).size,
    officialSourceLinkCount: items.filter(item => item.catalogKind === "official-source-link").length,
    pageFiles
  };
  await atomicJson(path.join(publicDataDir, "catalog.json"), manifest);

  // Verify every manifest entry exists and contains the expected item array.
  for (const relative of pageFiles) {
    const chunk = JSON.parse(await fs.readFile(path.join(publicDataDir, relative), "utf8"));
    if (!Array.isArray(chunk.items) || chunk.items.length === 0) {
      throw new Error(`Generated catalog chunk is invalid: ${relative}`);
    }
  }
  return { manifest, writtenItems, pageCount: pageFiles.length, addedOfficialItems: additions.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await buildCatalog();
  console.log(JSON.stringify({
    itemCount: result.writtenItems,
    pageCount: result.pageCount,
    addedOfficialItems: result.addedOfficialItems,
    modelCount: result.manifest.modelCount,
    setCount: result.manifest.setCount
  }, null, 2));
}
