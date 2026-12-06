import robotsParser from "robots-parser";

export function assertRobotsAllowed(robotsUrl, content, targetUrls, userAgent = "TokyoDollGalleryIndex/1.2", statusCode = 200) {
  if (!Array.isArray(targetUrls) || targetUrls.length === 0) {
    throw new Error("Robots preflight requires at least one target URL.");
  }
  // RFC 9309: a missing robots resource (404/410) is unavailable, not a crawl prohibition.
  // Authentication failures and server/network errors remain fail-closed.
  if ([404, 410].includes(Number(statusCode))) return true;
  if (Number(statusCode) === 401 || Number(statusCode) === 403 || Number(statusCode) >= 500) {
    throw new Error("Robots endpoint is restricted or unreachable (HTTP " + statusCode + ").");
  }
  if (Number(statusCode) >= 400 || typeof content !== "string") {
    throw new Error("Robots preflight requires a readable policy or a 404/410 response.");
  }
  const parser = robotsParser(robotsUrl, content);
  const blocked = targetUrls.find(url => parser.isAllowed(url, userAgent) !== true);
  if (blocked) throw new Error("Robots policy does not explicitly allow requested page: " + blocked);
  return true;
}
