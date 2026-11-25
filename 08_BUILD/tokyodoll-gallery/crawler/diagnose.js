import * as cheerio from "cheerio";
import { THREAD_BASE, threadPageUrl, detectChallenge } from "./parser.js";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const pages = [1, 38];
const imageExtension = /\.(?:jpe?g|png|webp|gif|avif|bmp|tiff?)(?:$|[?#])/i;

for (let index = 0; index < pages.length; index++) {
  const page = pages[index];
  const url = threadPageUrl(page, THREAD_BASE);
  const response = await fetch(url, {
    headers: {
      "user-agent": "TokyoDollGalleryIndex/1.1 (metadata-only; structural diagnostics)",
      "accept": "text/html,application/xhtml+xml"
    },
    redirect: "follow",
    signal: AbortSignal.timeout(30000)
  });
  const html = await response.text();
  const challenge = detectChallenge(html, response.status);
  if (challenge || !response.ok) {
    console.log(JSON.stringify({ page, status: response.status, challenge: challenge || null, blocked: true }));
    process.exit(3);
  }

  const $ = cheerio.load(html);
  const posts = $("li.postbitlegacy, li.postbit, .postcontainer");
  const bodySelector = "blockquote.postcontent, .postcontent, .post_message";
  let imageAnchors = 0;
  let directAnchors = 0;
  let viewerAnchors = 0;
  const examples = [];
  const hostCounts = {};
  posts.each((_, postEl) => {
    const body = $(postEl).find(bodySelector).first();
    body.find("a[href]").each((__, anchor) => {
      const img = $(anchor).find("img").first();
      if (!img.length) return;
      const href = $(anchor).attr("href") || "";
      let parsed;
      try { parsed = new URL(href, url); } catch { return; }
      if (!["http:", "https:"].includes(parsed.protocol)) return;
      imageAnchors++;
      const direct = imageExtension.test(parsed.pathname);
      if (direct) directAnchors++; else viewerAnchors++;
      hostCounts[parsed.hostname] = (hostCounts[parsed.hostname] || 0) + 1;
      if (examples.length < 12) {
        let thumb;
        try { thumb = new URL(img.attr("data-src") || img.attr("data-original") || img.attr("src") || "", url); } catch {}
        examples.push({
          hrefHost: parsed.hostname,
          hrefPath: parsed.pathname.slice(0, 110),
          directByExtension: direct,
          thumbnailHost: thumb?.hostname || null,
          thumbnailPath: thumb?.pathname?.slice(0, 90) || null
        });
      }
    });
  });
  console.log(JSON.stringify({
    page,
    status: response.status,
    title: $("title").text().trim(),
    htmlBytes: Buffer.byteLength(html),
    postContainers: posts.length,
    bodyImageAnchors: imageAnchors,
    directImageAnchors: directAnchors,
    viewerOrNonFileAnchors: viewerAnchors,
    sourceHosts: hostCounts,
    examples
  }));
  if (index < pages.length - 1) await sleep(2500);
}
