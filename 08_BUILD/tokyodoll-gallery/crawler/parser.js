import * as cheerio from "cheerio";
import crypto from "node:crypto";

const THREAD_BASE = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/";

function normaliseUrl(value, base) {
  try {
    const url = new URL(value, base);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.href;
  } catch {
    return null;
  }
}

function parseModelSet(text) {
  const cleaned = text.replace(/^TokyoDoll\s*/i, "").replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^(.+?)\s+-\s+Set\s+([A-Za-z0-9-]+)/i);
  if (!match) return { model: "", set: "" };
  return { model: match[1].trim(), set: match[2].trim().toUpperCase() };
}

export function parseThreadPage(html, pageNumber, pageUrl) {
  const $ = cheerio.load(html);
  const items = [];
  const postContainers = new Set();

  $("a[href]").each((_, anchor) => {
    const href = $(anchor).attr("href");
    const image = $(anchor).find("img").first();
    if (!href || !image.length) return;
    const thumbnailRaw = image.attr("src") || image.attr("data-src") || image.attr("data-original");
    const originalUrl = normaliseUrl(href, pageUrl);
    const thumbnailUrl = normaliseUrl(thumbnailRaw, pageUrl);
    if (!originalUrl || !thumbnailUrl || !/^https?:\/\//i.test(originalUrl)) return;
    const imageExt = /\.(jpe?g|png|webp|gif)(?:[?#]|$)/i;
    if (!imageExt.test(originalUrl) || !imageExt.test(thumbnailUrl)) return;
    const host = new URL(originalUrl).hostname.toLowerCase();
    const thumbHost = new URL(thumbnailUrl).hostname.toLowerCase();
    if (host !== thumbHost && !(host === "imx.to" && thumbHost.endsWith("imx.to"))) {
      // Cross-host thumbnails are permitted; exact target remains the anchor href.
    }
    const container = $(anchor).closest("blockquote, .postcontent, .post_message, .content, article, li");
    const scope = container.length ? container.first() : $(anchor).parent();
    const text = scope.text().replace(/\s+/g, " ").trim();
    const heading = scope.find("h1,h2,h3,h4,strong,b").filter((__, el) => /TokyoDoll|Set\s+/i.test($(el).text())).first().text().trim();
    const label = heading || text.match(/TokyoDoll[^\n]{0,180}/i)?.[0]?.trim() || "";
    const { model, set } = parseModelSet(label);
    const postAnchor = scope.closest("[id^='post'], .postbit, li[id*='post']").find("a[href*='#post'], a[href*='p=']").first();
    const sourcePost = normaliseUrl(postAnchor.attr("href") || pageUrl, pageUrl);
    const sourceHost = new URL(originalUrl).hostname;
    const key = crypto.createHash("sha256").update(originalUrl).digest("hex").slice(0,20);
    const id = `p${pageNumber}-${key}`;
    if (postContainers.has(id)) return;
    postContainers.add(id);
    items.push({
      id, model, set, label: label || (model && set ? `TokyoDoll ${model} - Set ${set}` : "Unclassified TokyoDoll image"),
      thumbnailUrl, originalUrl, sourcePage: pageNumber, sourcePost, sourcePageUrl: pageUrl,
      sourceHost, extractionStatus: model && set ? "parsed" : "needs-review"
    });
  });
  return { items, title: $("title").text().trim(), pageNumber };
}

export function detectChallenge(html, statusCode) {
  const body = String(html || "").slice(0, 200000).toLowerCase();
  if ([401, 403, 429].includes(statusCode)) return `HTTP_${statusCode}`;
  if (/captcha|cloudflare ray id|checking your browser|verify you are human|access denied|security challenge/.test(body)) return "CHALLENGE_OR_ACCESS_DENIED";
  if (!/Tokyo Doll my collection|TokyoDoll/i.test(body)) return "UNEXPECTED_PAGE_LAYOUT";
  return null;
}

export function parseModelSetForTest(text) {
  return parseModelSet(text);
}

export { THREAD_BASE };
