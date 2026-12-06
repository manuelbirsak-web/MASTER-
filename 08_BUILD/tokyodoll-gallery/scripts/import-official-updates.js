import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { assertRobotsAllowed } from "../crawler/robots-policy.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_ID = "tokyodoll-official-updates";
const START_URL = "https://www.tokyodoll.tv/update.html";
const USER_AGENT = "TokyoDollGalleryIndex/1.2 (public metadata links only)";
const MONTHS = Object.fromEntries("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ").map((m,i)=>[m,i]));

export function parseDate(text) {
  const match = String(text).match(/(?:NEW\s+)?([A-Z][a-z]{2})\s+(\d{1,2})(?:st|nd|rd|th)?[,]?\s+(20\d{2})/);
  if (!match || MONTHS[match[1]] === undefined) return null;
  return new Date(Date.UTC(Number(match[3]), MONTHS[match[1]], Number(match[2]))).toISOString().slice(0,10);
}
export function parseLabel(text) {
  const clean = String(text).replace(/\bVIP\b/gi, "").replace(/\s+/g," ").trim();
  const match = clean.match(/^(.+?)\s+(\d{3,5}[A-Z]?)$/i);
  if (!match) return { model: "", set: "" };
  return { model: match[1].trim(), set: match[2].toUpperCase() };
}
export function pageUrl(page) {
  if (!Number.isInteger(page) || page < 1) throw new Error("Page number must be a positive integer.");
  return page === 1 ? START_URL : new URL(`update_${String(page - 1).padStart(2, "0")}.html`, START_URL).href;
}
async function fetchHtml(url) {
  const response = await fetch(url, { headers: { "user-agent": USER_AGENT, accept: "text/html" }, redirect: "error", signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`Official updates fetch failed: HTTP ${response.status} at ${url}`);
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) throw new Error(`Unexpected content type at ${url}: ${type}`);
  return response.text();
}
export function extractItems(html, sourceUrl) {
  const $ = cheerio.load(html);
  const itemsById = new Map();

  // The publisher's update cards are list items. Read one card at a time so
  // its heading, date and content-type remain associated across sibling anchors.
  $("li, div.update, div").each((_, element) => {
    const card = $(element);
    const sampleAnchor = card.find("a[href]").toArray().find(anchor => {
      const href = $(anchor).attr("href") || "";
      return href.includes("sample_") && href.endsWith(".html");
    });
    if (!sampleAnchor) return;

    const href = $(sampleAnchor).attr("href") || "";
    const url = new URL(href, sourceUrl);
    const prefix = "/sample_";
    const suffix = ".html";
    if (url.protocol !== "https:" || url.hostname !== "www.tokyodoll.tv" ||
        !url.pathname.startsWith(prefix) || !url.pathname.endsWith(suffix)) return;
    const idNumber = url.pathname.slice(prefix.length, -suffix.length);
    if (!idNumber || [...idNumber].some(character => character < "0" || character > "9")) return;

    const cardText = card.text().replace(/\s+/g, " ").trim();
    const labelCandidates = [card.find("h3 a,h4 a,h3,h4").first().text(), $(sampleAnchor).text()]
      .map(value => String(value || "").replace(/\s+/g, " ").trim());
    const label = labelCandidates.find(value => { const parsed = parseLabel(value); return Boolean(parsed.model && parsed.set); }) || "";
    const { model, set } = parseLabel(label);
    const date = parseDate(cardText);
    const contentType = (cardText.match(/\b(VIP\s+MOVIES|VIP\s+PHOTOS|MOVIES|PHOTOS)\b/i) || [])[1]?.toUpperCase() || "UNSPECIFIED";

    // This gallery indexes photo sets only; movie entries must not appear as photo sets.
    console.log("CARD_DEBUG", idNumber, JSON.stringify({ label, model, set, date, contentType, cardText }));
    if (!contentType.includes("PHOTOS")) return;
    if (!model || !set || !date) return;

    itemsById.set(`tokyodoll-official-${idNumber}`, {
      id: `tokyodoll-official-${idNumber}`, model, set, label,
      thumbnailUrl: null, originalUrl: url.href, originalKind: "official-sample-page",
      resolutionStatus: "official-source-link", catalogKind: "official-source-link",
      contentType, publishedAt: date, sourcePage: 90001, sourcePost: url.href,
      sourcePageUrl: sourceUrl, sourceHost: "www.tokyodoll.tv", sourceId: SOURCE_ID,
      sourceThread: START_URL, extractionStatus: "parsed",
      ageProvenanceStatus: "source-2257-declaration", ageProvenanceUrl: "https://www.tokyodoll.tv/legal.html"
    });
  });
  return [...itemsById.values()];
}

export async function importOfficialUpdates({ outputFile = path.join(ROOT,"data/official-updates.json"), maxPages = 18 } = {}) {
  // Public metadata-only indexing is allowed by the source registry. Check live robots.txt;
  // do not impose an undocumented written-permission environment gate.
  const robotsUrl = new URL("/robots.txt", START_URL).href;
  const robotsResponse = await fetch(robotsUrl, { headers: { "user-agent": USER_AGENT, accept: "text/plain" }, redirect: "error", signal: AbortSignal.timeout(25000) });
  if (!robotsResponse.ok) throw new Error(`Robots preflight failed: HTTP ${robotsResponse.status} at ${robotsUrl}`);
  const robotsText = await robotsResponse.text();
  const targetUrls = Array.from({ length: maxPages }, (_, index) => pageUrl(index + 1));
  assertRobotsAllowed(robotsUrl, robotsText, targetUrls, USER_AGENT);
  const all = new Map();
  let pagesFetched = 0;
  let lastPageDiagnostics = null;
  for (let page=1; page<=maxPages; page++) {
    const url = pageUrl(page);
    const html = await fetchHtml(url);
    const items = extractItems(html, url);
    const $ = cheerio.load(html);
    lastPageDiagnostics = {
      pageTitle: $("title").first().text().trim().slice(0,120),
      sampleLinkCount: $("a[href]").toArray().filter(a => /sample_\d+\.html/i.test($(a).attr("href") || "")).length,
      htmlLength: html.length
    };
    for (const item of items) all.set(item.id,item);
    pagesFetched++;
    const hasNext = $("a").toArray().some(a => /next/i.test($(a).text()) && $(a).attr("href"));
    if (!hasNext || lastPageDiagnostics.sampleLinkCount === 0) break;
  }
  if (all.size === 0) throw new Error(`No valid official metadata records found; existing data was not overwritten. Diagnostics: ${JSON.stringify(lastPageDiagnostics)}. No access controls or age gates were bypassed.`);
  const sorted = [...all.values()].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||b.id.localeCompare(a.id));
  const output = { schemaVersion:1, sourceId:SOURCE_ID, sourcePage:90001, sourcePageUrl:START_URL, generatedAt:new Date().toISOString(), pagesFetched, items:sorted };
  await fs.mkdir(path.dirname(outputFile),{recursive:true});
  const temp = outputFile + ".tmp";
  await fs.writeFile(temp,JSON.stringify(output,null,2)+"\n","utf8");
  await fs.rename(temp,outputFile);
  return { pagesFetched, itemCount:sorted.length, outputFile };
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const result=await importOfficialUpdates();
  console.log(JSON.stringify(result,null,2));
}
