import * as cheerio from "cheerio";
import { THREAD_BASE, threadPageUrl, detectChallenge } from "./parser.js";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const pages = [1, 38];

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
  const postSelectors = ["li.postbit", "li.postbitlegacy", ".postcontainer", "li[id^='post_']", "[id^='post_']", ".postbit"];
  const bodySelectors = ["blockquote.postcontent", ".postcontent", ".post_message", ".postbody", ".content"];
  const selectorCounts = Object.fromEntries(postSelectors.map(selector => [selector, $(selector).length]));
  const bodyCounts = Object.fromEntries(bodySelectors.map(selector => [selector, $(selector).length]));
  let imageAnchorsInsideBodies = 0;
  for (const selector of bodySelectors) {
    $(selector).each((_, el) => { imageAnchorsInsideBodies += $(el).find("a[href] img").length; });
  }
  const firstPost = $(postSelectors.join(",")).first();
  console.log(JSON.stringify({
    page,
    status: response.status,
    title: $("title").text().trim(),
    htmlBytes: Buffer.byteLength(html),
    totalImages: $("img").length,
    totalImageAnchors: $("a:has(img)").length,
    imageAnchorsInsideBodies,
    postSelectorCounts: selectorCounts,
    bodySelectorCounts: bodyCounts,
    firstPostTag: firstPost.length ? firstPost[0].tagName : null,
    firstPostId: firstPost.attr("id") || null,
    firstPostClasses: firstPost.attr("class") || null
  }));
  if (index < pages.length - 1) await sleep(2500);
}
