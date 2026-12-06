import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_ID = "tokyodoll-official-updates";
const START_URL = "https://www.tokyodoll.tv/update.html";
const USER_AGENT = "TokyoDollGalleryIndex/1.3 (public metadata links only)";
const MONTHS = Object.fromEntries("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ").map((m, i) => [m, i]));

export function parseDate(text) {
  const match = String(text).match(/(?:NEW\s+)?([A-Z][a-z]{2})\s+(\d{1,2})(?:st|nd|rd|th)?[,]?\s+(20\d{2})/);
  if (!match || MONTHS[match[1]] === undefined) return null;
  const date = new Date(Date.UTC(Number(match[3]), MONTHS[match[1]], Number(match[2])));
  if (date.getUTCFullYear() !== Number(match[3]) || date.getUTCMonth() !== MONTHS[match[1]] || date.getUTCDate() !== Number(match[2])) return null;
  return date.toISOString().slice(0, 10);
}

export function parseLabel(text) {
  const clean = String(text).replace(/\bVIP\b/gi, "").replace(/\s+/g, " ").trim();
  const match = clean.match(/^(.+?)\s+(\d{3,5}[A-Z]?)$/i);
  if (!match) return { model: "", set: "" };
  return { model: match[1].trim(), set: match[2].toUpperCase() };
}

export function pageUrl(page) {
  if (!Number.isInteger(page) || page < 1) throw new Error("Page number must be a positive integer.");
  return page === 1 ? START_URL : new URL(`update_${String(page - 1).padStart(2, "0")}.html`, START_URL).href;
}

async function fetchHtml(url) {
  const response = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "text/html" },
    redirect: "error",
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error(`Official updates fetch failed: HTTP ${response.status} at ${url}`);
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) throw new Error(`Unexpected content type at ${url}: ${type}`);
  return response.text();
}

function samplePageMatch(href, sourceUrl) {
  try {
    const url = new URL(href, sourceUrl);
    if (url.protocol !== "https:" || url.hostname !== "www.tokyodoll.tv") return null;
    return url.pathname.match(/^\/sample_(\d+)\.html$/);
  } catch {
    return null;
  }
}

function findCard(anchor, $) {
  const listItem = $(anchor).closest("li.col-sm-3");
  if (listItem.length) return listItem;
  let card = $(anchor);
  for (let depth = 0; depth < 10 && card.parent().length; depth++) {
    const parent = card.parent();
    const text = parent.text().replace(/\s+/g, " ").trim();
    if (/20\d{2}/.test(text) && text.length < 1200) return parent;
    card = parent;
  }
  return $(anchor).parent();
}

function extractUpdateThumbnail(card, sourceUrl) {
  const raw = card.find("img.img-responsive.wp-post-image").first().attr("src")
    || card.find("img[src]").first().attr("src");
  if (!raw) return null;
  try {
    const image = new URL(raw, sourceUrl);
    if (image.protocol !== "https:" || image.hostname !== "www.tokyodoll.tv" ||
        !/^\/thumb\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(image.pathname)) return null;
    return image.href;
  } catch {
    return null;
  }
}

export function extractSampleImageUrl(html, pageUrl) {
  const $ = cheerio.load(html);
  const raw = $(".single_full_image img[src]").first().attr("src");
  if (!raw) return null;
  let image;
  try { image = new URL(raw, pageUrl); } catch { return null; }
  if (image.protocol !== "https:" || image.hostname !== "www.tokyodoll.tv" ||
      !/^\/sample\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(image.pathname)) return null;
  return image.href;
}

export function hasNextUpdatePage(html, currentPage, sourceUrl) {
  const $ = cheerio.load(html);
  const nextPath = currentPage === 1
    ? "/update_01.html"
    : `/update_${String(currentPage).padStart(2, "0")}.html`;
  return $("a[href]").toArray().some(node => {
    try {
      const url = new URL($(node).attr("href") || "", sourceUrl);
      return url.protocol === "https:" && url.hostname === "www.tokyodoll.tv" && url.pathname === nextPath;
    } catch {
      return false;
    }
  });
}

export function extractItems(html, sourceUrl) {
  const $ = cheerio.load(html);
  const itemsById = new Map();

  $("a[href]").each((_, node) => {
    const href = $(node).attr("href") || "";
    const match = samplePageMatch(href, sourceUrl);
    if (!match) return;

    const url = new URL(href, sourceUrl);
    const card = findCard(node, $);
    const cardText = card.text().replace(/\s+/g, " ").trim();
    const candidates = [
      $(node).text(),
      $(node).attr("title") || "",
      card.find("h3,h4").first().text(),
      card.find("img[alt]").first().attr("alt") || "",
      card.find("img[title]").first().attr("title") || "",
      ...card.find("a[href]").toArray().map(a => $(a).text() || $(a).attr("title") || "")
    ].map(value => String(value || "").replace(/\s+/g, " ").trim());
    const label = candidates.find(value => {
      const parsed = parseLabel(value);
      return Boolean(parsed.model && parsed.set);
    }) || "";
    const { model, set } = parseLabel(label);
    const date = parseDate(card.find(".date-line").first().text() || cardText);
    const classificationText = card.find(".photo-tag,.movie-tag").first().text() || cardText;
    const contentType = /VIP\s*PHOTOS/i.test(classificationText) ? "VIP PHOTOS"
      : /PHOTOS/i.test(classificationText) ? "PHOTOS"
      : /VIP\s*MOVIES/i.test(classificationText) ? "VIP MOVIES"
      : /MOVIES/i.test(classificationText) ? "MOVIES"
      : "UNSPECIFIED";

    // Only public photo-set references belong in this gallery; movie products are excluded.
    if (!contentType.includes("PHOTOS") || !model || !set || !date) return;

    const id = `tokyodoll-official-${match[1]}`;
    itemsById.set(id, {
      id, model, set, label, thumbnailUrl: extractUpdateThumbnail(card, sourceUrl), originalUrl: url.href,
      originalKind: "official-sample-page", resolutionStatus: "official-source-link",
      catalogKind: "official-source-link", contentType, publishedAt: date,
      sourcePage: 90001, sourcePost: url.href, sourcePageUrl: sourceUrl,
      sourceHost: "www.tokyodoll.tv", sourceId: SOURCE_ID, sourceThread: START_URL,
      extractionStatus: "parsed", ageProvenanceStatus: "source-2257-declaration",
      ageProvenanceUrl: "https://www.tokyodoll.tv/legal.html"
    });
  });
  return [...itemsById.values()];
}

export async function importOfficialUpdates({ outputFile = path.join(ROOT, "data/official-updates.json"), maxPages = 18 } = {}) {
  const all = new Map();
  let pagesFetched = 0;
  let lastPageDiagnostics = null;
  for (let page = 1; page <= maxPages; page++) {
    const url = pageUrl(page);
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const sampleLinkCount = $("a[href]").toArray()
      .filter(a => Boolean(samplePageMatch($(a).attr("href") || "", url))).length;
    const items = extractItems(html, url);
    lastPageDiagnostics = {
      pageTitle: $("title").first().text().trim().slice(0, 120),
      sampleLinkCount,
      extractedPhotoCount: items.length,
      htmlLength: html.length
    };
    for (const item of items) all.set(item.id, item);
    pagesFetched++;
    // The publisher uses numbered pagination rather than a textual "Next" link.
    // Continue through every populated page, including movie-only pages, then stop on the first empty page.
    if (sampleLinkCount === 0) break;
    if (!hasNextUpdatePage(html, page, url)) break;
  }
  if (all.size === 0) throw new Error(`No valid official photo metadata found; existing data was not overwritten. Diagnostics: ${JSON.stringify(lastPageDiagnostics)}.`);

  const sorted = [...all.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.id.localeCompare(a.id));
  const sampleImagesFetched = sorted.filter(item => item.thumbnailUrl).length;
  const output = {
    schemaVersion: 1, sourceId: SOURCE_ID, sourcePage: 90001,
    sourcePageUrl: START_URL, generatedAt: new Date().toISOString(),
    pagesFetched, sampleImagesFetched, items: sorted
  };
  await fs.mkdir(path.dirname(outputFile), { recursive: true });
  const temp = outputFile + ".tmp";
  await fs.writeFile(temp, JSON.stringify(output, null, 2) + "\n", "utf8");
  await fs.rename(temp, outputFile);
  return { pagesFetched, itemCount: sorted.length, sampleImagesFetched, outputFile };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await importOfficialUpdates();
  console.log(JSON.stringify(result, null, 2));
}
