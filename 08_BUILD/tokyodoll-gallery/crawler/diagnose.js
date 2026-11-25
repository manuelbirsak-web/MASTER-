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
  if (page === 1) {
    let viewerHref = null;
    posts.each((_, postEl) => {
      if (viewerHref) return;
      const body = $(postEl).find(bodySelector).first();
      const anchor = body.find("a[href]").filter((__, el) => {
        const href = $(el).attr("href") || "";
        return /(?:^|\/)i\//i.test(href) && $(el).find("img").length > 0;
      }).first();
      if (anchor.length) viewerHref = anchor.attr("href");
    });
    if (viewerHref) {
      const viewerUrl = new URL(viewerHref, url).href;
      const viewerResponse = await fetch(viewerUrl, {
        headers: { "user-agent": "TokyoDollGalleryIndex/1.1 (metadata-only; viewer destination inspection)" },
        redirect: "follow",
        signal: AbortSignal.timeout(30000)
      });
      const viewerHtml = await viewerResponse.text();
      const viewer$ = cheerio.load(viewerHtml);
      const metaImages = ["meta[property='og:image']", "meta[name='twitter:image']", "meta[property='og:image:secure_url']"]
        .map(selector => viewer$(selector).attr("content")).filter(Boolean);
      const imageSources = viewer$("img").map((_, img) => viewer$(img).attr("src") || viewer$(img).attr("data-src") || "").get().filter(Boolean).slice(0, 12);
      const rawUrls = [...new Set((viewerHtml.match(/https?:\\?\/\\?\/[^"'<>\\s]+/g) || []).map(x => x.replaceAll("\\/", "/").replace(/\\\\u0026/g, "&")))];
      const imageRelatedUrls = rawUrls.map(safeUrl).filter(x => x && (/imx\\.to|image|upload|\\.(?:jpe?g|png|webp|gif)/i.test(x.host + x.path))).slice(0, 30);
      const scriptSources = viewer$("script[src]").map((_, el) => viewer$(el).attr("src")).get().slice(0, 12);
      const safeUrl = value => {
        try { const parsed = new URL(value, viewerUrl); return { host: parsed.hostname, path: parsed.pathname.slice(0, 140), directByExtension: imageExtension.test(parsed.pathname) }; }
        catch { return null; }
      };
      console.log(JSON.stringify({
        viewerInspection: true,
        status: viewerResponse.status,
        finalHost: new URL(viewerResponse.url).hostname,
        title: viewer$("title").text().trim(),
        metaImages: metaImages.map(safeUrl).filter(Boolean),
        imageSources: imageSources.map(safeUrl).filter(Boolean),
        imageRelatedUrls,
        scriptSources: scriptSources.map(safeUrl).filter(Boolean)
      }));
    } else {
      console.log(JSON.stringify({ viewerInspection: false, reason: "no viewer link located in first post containers" }));
    }
  }
  if (index < pages.length - 1) await sleep(2500);
}
