import robotsParser from "robots-parser";

export function assertRobotsAllowed(robotsUrl, content, targetUrls, userAgent = "TokyoDollGalleryIndex/1.1") {
  if (typeof content !== "string" || !Array.isArray(targetUrls) || targetUrls.length === 0) {
    throw new Error("Robots preflight requires a text policy and at least one target URL.");
  }
  const parser = robotsParser(robotsUrl, content);
  const blocked = targetUrls.find(url => parser.isAllowed(url, userAgent) !== true);
  if (blocked) throw new Error("Robots policy does not explicitly allow requested page: " + blocked);
  return true;
}
