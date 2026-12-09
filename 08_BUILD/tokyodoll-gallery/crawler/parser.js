import * as cheerio from "cheerio";
import crypto from "node:crypto";
import { cleanModelName } from "../src/set-identity.js";
import { parseSourceTitle } from "./source-metadata-parser.js";

export const THREAD_BASE = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/";

export function threadPageUrl(page, baseUrl = THREAD_BASE, pagination = "auto") {
  if (!Number.isInteger(page) || page < 1) throw new Error("Page number must be a positive integer");
  const url = new URL(baseUrl);
  const mode = pagination === "auto"
    ? (/\/threads\/\d+-[^/]+\/?$/i.test(url.pathname) && !/6853166/i.test(url.pathname) ? "path" : "query")
    : pagination;
  if (!["path", "query"].includes(mode)) throw new Error("Pagination must be path or query");
  url.searchParams.delete("page");
  if (mode === "path") {
    url.pathname = url.pathname.replace(/\/+$/, "");
    if (page > 1) url.pathname += `/page${page}`;
  } else if (page > 1) {
    url.searchParams.set("page", String(page));
  }
  return url.href;
}

function normaliseUrl(value, base) {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    url.hash = "";
    return url.href;
  } catch { return null; }
}

function isDirectImageUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return /\.(?:jpe?g|png|webp|gif|avif|bmp|tiff?)(?:$)/i.test(url.pathname);
  } catch { return false; }
}

function isKnownImageViewerUrl(value) {
  try {
    const url = new URL(value);
    return url.hostname.toLowerCase() === "imx.to" && (/^\/i\/[a-z0-9_-]+\/?$/i.test(url.pathname) || /^\/img-[a-z0-9_-]+\.html$/i.test(url.pathname));
  } catch { return false; }
}

function parseModelSet(text) {
  const source = parseSourceTitle(text);
  if (source?.set) return { model: cleanModelName(source.model), set: source.set };

  const cleaned = String(text || "").replace(/^Originally Posted by [^\s]+\s+/i, "").replace(/^TokyoDoll\s+TokyoDoll\.tv\s*-\s*/i, "").replace(/^\[TokyoDoll(?:\.tv)?\]\s*/i, "").replace(/^TokyoDoll(?:\.?tv)?\s*-?\s*/i, "").replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^(.+?)\s+-\s+(VIP\s+Set|Set\s+VIP|Set|VIP)\s+([A-Za-z]?\d+\s*[A-Za-z]?)/i);
  if (match) {
    const isVip = /VIP/i.test(match[2]);
    return {
      model: cleanModelName(match[1]),
      set: (isVip ? "VIP " : "") + match[3].replace(/\s+/g, "").toUpperCase()
    };
  }
  const shorthand = cleaned.match(/^(.+?)\s+(S\d{2,}[A-Z]?)\s*(?:x\d+)?(?:\s|$)/i);
  if (shorthand) return { model: cleanModelName(shorthand[1]), set: shorthand[2].toUpperCase() };
  return { model: "", set: "" };
}

export function parseThreadPage(html, pageNumber, pageUrl, targetPostId = null, expectedIdentity = null) {
  const $ = cheerio.load(html);
  const items = [];
  const seen = new Set();
  const diagnostics = { postCount: 0, bodyCount: 0, imageAnchorCount: 0, identitySkipped: 0, candidateLinkCount: 0, acceptedLinkCount: 0, unsupportedLinkCount: 0, hostCounts: {}, unsupportedSamples: [], parsedExamples: [], examples: [] };
  const postSelector = targetPostId ? `#post_${String(targetPostId)}` : "li.postbit, li.postbitlegacy, .postcontainer";

  // Only inspect image links inside actual forum post bodies; optionally restrict to one exact post.
  $(postSelector).each((_, postEl) => {
    diagnostics.postCount++;
    const post = $(postEl);
    const body = post.find("div[id^='post_message_'], [id^='post_message_'], blockquote.postcontent, .postcontent, .post_message").first();
    if (!body.length) return;
    diagnostics.bodyCount++;

    const heading = post.find("heading.title.icon a, heading.title a, heading.title, h2.title, .posttitle h2, h2").first().text().trim();
    const postText = body.text().replace(/\s+/g, " ").trim();
    const bodySetLabel = postText.match(/^.{0,180}?\s+-\s+(?:(?:VIP\s+Set|Set\s+VIP|Set|VIP)\s+[A-Za-z]?\d+\s*[A-Za-z]?|S\d{2,}[A-Z]?)(?:\s+-\s+x\d+)?/i)?.[0]?.trim() || "";
    const hasSetIdentity = /(?:VIP\s+Set|Set\s+VIP|Set|VIP)\s+[A-Za-z]?\d+/i.test(heading) || /\bS\d{2,}[A-Z]?\b/i.test(heading);
    const label = hasSetIdentity ? heading : (bodySetLabel || heading);
    const parsedIdentity = parseModelSet(label);
    const model = parsedIdentity.model || expectedIdentity?.model || "";
    const set = parsedIdentity.set || expectedIdentity?.set || "";
    const imageAnchors = body.find("a[href]").filter((__, anchor) => $(anchor).find("img").length > 0);
    diagnostics.imageAnchorCount += imageAnchors.length;
    if (expectedIdentity?.requireIdentity && (!model || !set)) {
      diagnostics.identitySkipped++;
      if (diagnostics.examples.length < 5) diagnostics.examples.push({ heading, bodyText: postText.slice(0, 180), model, set, imageAnchors: imageAnchors.length });
      return;
    }
    if (diagnostics.parsedExamples.length < 8) diagnostics.parsedExamples.push({ heading, model, set, imageAnchors: imageAnchors.length, bodyText: postText.slice(0, 140) });
    const postLink = post.find("a[href*='#post'], a[href*='p=']").first().attr("href");
    const sourcePost = normaliseUrl(postLink, pageUrl) || pageUrl;
    const postIdFromElement = (post.attr("id") || "").match(/post_(\d+)/)?.[1];
    let postIdFromLink = "";
    try {
      const parsedPostLink = new URL(postLink, pageUrl);
      postIdFromLink = parsedPostLink.searchParams.get("p") || parsedPostLink.hash.match(/post(\d+)/)?.[1] || "";
    } catch { /* sourcePost already falls back to the page URL */ }
    const postId = postIdFromElement || postIdFromLink || "";

    body.find("a[href]").each((__, anchor) => {
      const image = $(anchor).find("img").first();
      if (!image.length) return;

      const originalUrl = normaliseUrl($(anchor).attr("href"), pageUrl);
      const thumbnailRaw = image.attr("data-src") || image.attr("data-original") || image.attr("data-full") || image.attr("src");
      const thumbnailUrl = normaliseUrl(thumbnailRaw, pageUrl);
      if (!originalUrl || !thumbnailUrl) return;
      if (new URL(originalUrl).protocol !== "https:" || new URL(thumbnailUrl).protocol !== "https:") return;
      diagnostics.candidateLinkCount++;
      const parsedOriginal = new URL(originalUrl);
      const host = parsedOriginal.hostname.toLowerCase();
      diagnostics.hostCounts[host] = (diagnostics.hostCounts[host] || 0) + 1;

      const direct = isDirectImageUrl(originalUrl);
      let viewer = isKnownImageViewerUrl(originalUrl);
      if (!direct && !viewer) {
        diagnostics.unsupportedLinkCount++;
        if (diagnostics.unsupportedSamples.length < 8) diagnostics.unsupportedSamples.push({ host, path: parsedOriginal.pathname.slice(0, 100) });
        if (parsedOriginal.protocol !== "https:") return;
        // An HTTPS anchor wrapping an actual thumbnail is retained as an unresolved viewer link; do not resolve or download it.
        viewer = true;
      }
      diagnostics.acceptedLinkCount++;

      // Viewer pages are retained as image-specific destinations, never mislabeled as direct files.
      const originalKind = direct ? "direct-image" : "image-viewer";
      const resolutionStatus = direct ? "direct-link-confirmed" : "viewer-link-unresolved";
      const key = originalUrl;
      if (seen.has(key)) return;
      seen.add(key);
      const digest = crypto.createHash("sha256").update(originalUrl).digest("hex").slice(0, 20);
      items.push({
        id: `p${pageNumber}-${digest}`,
        model, set,
        label: label || "Unclassified image",
        thumbnailUrl, originalUrl, originalKind, resolutionStatus,
        sourcePage: pageNumber, sourcePost, sourcePageUrl: pageUrl, postId,
        sourceHost: new URL(originalUrl).hostname.toLowerCase(),
        extractionStatus: model && set ? "parsed" : "needs-review"
      });
    });
  });

  return { items, title: $("title").text().trim(), pageNumber, diagnostics };
}

export function detectChallenge(html, statusCode, expectedTitle = /Tokyo\s*Doll/i) {
  const body = String(html || "").slice(0, 200000).toLowerCase();
  if ([401, 403, 429].includes(statusCode)) return `HTTP_${statusCode}`;
  if (/captcha|cloudflare ray id|checking your browser|verify you are human|access denied|security challenge/.test(body)) return "CHALLENGE_OR_ACCESS_DENIED";
  const titlePattern = expectedTitle instanceof RegExp ? expectedTitle : new RegExp(String(expectedTitle), "i");
  if (!titlePattern.test(body) || !/<title|postbit|postcontainer/i.test(body)) return "UNEXPECTED_PAGE_LAYOUT";
  return null;
}

export function parseModelSetForTest(text) { return parseModelSet(text); }
