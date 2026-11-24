import * as cheerio from "cheerio";
import crypto from "node:crypto";

export const THREAD_BASE = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/";

function normaliseUrl(value, base) {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.href;
  } catch {
    return null;
  }
}

function parseModelSet(text) {
  const cleaned = String(text || "").replace(/^TokyoDoll\s*/i, "").replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^(.+?)\s+-\s+Set\s+([A-Za-z0-9-]+)/i);
  if (!match) return { model: "", set: "" };
  return { model: match[1].trim(), set: match[2].trim().toUpperCase() };
}

export function parseThreadPage(html, pageNumber, pageUrl) {
  const $ = cheerio.load(html);
  const items = [];
  const seen = new Set();

  $("a[href]").each((_, anchor) => {
    const image = $(anchor).find("img").first();
    if (!image.length) return;

    const originalUrl = normaliseUrl($(anchor).attr("href"), pageUrl);
    const thumbnailRaw = image.attr("src") || image.attr("data-src") || image.attr("data-original");
    const thumbnailUrl = normaliseUrl(thumbnailRaw, pageUrl);
    if (!originalUrl || !thumbnailUrl) return;
    if (!/\.(?:jpe?g|png|webp|gif)(?:[?#]|$)/i.test(originalUrl)) return;
    if (/vipergirls\.to\/images\//i.test(originalUrl)) return;

    // Prefer the outer vBulletin post, because the set heading is often a sibling
    // of the quote/thumbnail block rather than its ancestor.
    const post = $(anchor).parents("li[id^='post_'], .postbit").last();
    const fallbackScope = $(anchor).parents(".postcontent, .post_message, blockquote").last();
    const scope = post.length ? post : (fallbackScope.length ? fallbackScope : $(anchor).parent());

    const heading = scope.find("h1,h2,h3,h4,strong,b")
      .filter((__, el) => /TokyoDoll|Set\s+/i.test($(el).text()))
      .first().text().trim();
    const text = scope.text().replace(/\s+/g, " ").trim();
    const label = heading || text.match(/TokyoDoll[^]{0,180}?Set\s+[A-Za-z0-9-]+(?:\s+-\s+x\d+)?/i)?.[0]?.trim() || "";
    const { model, set } = parseModelSet(label);

    const key = originalUrl;
    if (seen.has(key)) return;
    seen.add(key);

    const postLink = scope.find("a[href*='#post'], a[href*='p=']").first().attr("href");
    const sourcePost = normaliseUrl(postLink, pageUrl) || pageUrl;
    const digest = crypto.createHash("sha256").update(originalUrl).digest("hex").slice(0, 20);

    items.push({
      id: \`p\${pageNumber}-\${digest}\`,
      model,
      set,
      label: label || "Unclassified TokyoDoll image",
      thumbnailUrl,
      originalUrl,
      sourcePage: pageNumber,
      sourcePost,
      sourcePageUrl: pageUrl,
      sourceHost: new URL(originalUrl).hostname.toLowerCase(),
      extractionStatus: model && set ? "parsed" : "needs-review"
    });
  });

  return { items, title: $("title").text().trim(), pageNumber };
}

export function detectChallenge(html, statusCode) {
  const body = String(html || "").slice(0, 200000).toLowerCase();
  if ([401, 403, 429].includes(statusCode)) return \`HTTP_\${statusCode}\`;
  if (/captcha|cloudflare ray id|checking your browser|verify you are human|access denied|security challenge/.test(body)) {
    return "CHALLENGE_OR_ACCESS_DENIED";
  }
  if (!/Tokyo Doll my collection|TokyoDoll/i.test(body)) return "UNEXPECTED_PAGE_LAYOUT";
  return null;
}

export function parseModelSetForTest(text) {
  return parseModelSet(text);
}
