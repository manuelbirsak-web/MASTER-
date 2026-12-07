import test from "node:test";
import assert from "node:assert/strict";
import {
  IMAGE_LINK_STATUS as STATUS,
  collectImageUrlTargets,
  fingerprintTargets,
  validationReportMatches,
  decodeStatusBitmap,
  statusName
} from "../scripts/image-link-validation-core.js";
import { validateOneTarget } from "../scripts/validate-image-links.js";

function fakeResponse(status, type, url, body = "") {
  const bytes = new TextEncoder().encode(body);
  return {
    status,
    ok: status >= 200 && status < 300,
    url,
    redirected: false,
    headers: new Headers({ "content-type": type }),
    body: {
      getReader() {
        let used = false;
        return {
          async read() {
            if (used) return { done: true };
            used = true;
            return { done: false, value: bytes };
          },
          async cancel() {}
        };
      },
      async cancel() {}
    }
  };
}

test("collects unique thumbnail and original URLs from photo records only", () => {
  const items = [
    { id: "1", model: "Model A", set: "001", thumbnailUrl: "https://img.example/a.jpg", originalUrl: "https://view.example/a", originalKind: "image-viewer" },
    { id: "2", model: "Model A", set: "001", thumbnailUrl: "https://img.example/a.jpg#preview", originalUrl: "https://view.example/b", originalKind: "image-viewer" },
    { id: "3", model: "Model A", set: "001", thumbnailUrl: "https://img.example/nav.png", originalUrl: "https://forum.example/showthread.php?id=1", originalKind: "direct-image" },
    { id: "4", model: "Model A", set: "001", thumbnailUrl: null, originalUrl: "https://forum.example/post/1", originalKind: "source-post" }
  ];
  const targets = collectImageUrlTargets(items);
  assert.equal(targets.length, 3);
  assert.ok(targets.some(x => x.url === "https://img.example/a.jpg" && x.roles.includes("thumbnail")));
  assert.ok(targets.some(x => x.url === "https://view.example/a" && x.roles.includes("original-viewer")));
});

test("validation report must match the exact URL fingerprint and complete bitmap", () => {
  const targets = collectImageUrlTargets([
    { id: "1", model: "Model A", set: "001", thumbnailUrl: "https://img.example/a.jpg", originalUrl: "https://img.example/a.jpg", originalKind: "direct-image" }
  ]);
  const report = {
    schemaVersion: 1,
    kind: "image-link-validation",
    catalogFingerprint: fingerprintTargets(targets),
    uniqueUrlCount: targets.length,
    checkedUrlCount: targets.length,
    coverageComplete: true,
    statusBitmap: Buffer.from([STATUS.AVAILABLE]).toString("base64")
  };
  assert.equal(validationReportMatches(report, targets), true);
  assert.equal(validationReportMatches({ ...report, catalogFingerprint: "stale" }, targets), false);
  assert.equal(validationReportMatches({ ...report, coverageComplete: false }, targets), false);
  assert.equal(decodeStatusBitmap(report).length, 1);
  assert.equal(statusName(STATUS.AVAILABLE), "available");
});

test("HTTP 404 and 429 are classified as broken and blocked", async () => {
  const broken = await validateOneTarget(
    { url: "https://img.example/missing.jpg", roles: ["thumbnail"] },
    { fetchImpl: async () => fakeResponse(404, "text/html", "https://img.example/missing.jpg") }
  );
  const blocked = await validateOneTarget(
    { url: "https://img.example/limited.jpg", roles: ["thumbnail"] },
    { fetchImpl: async () => fakeResponse(429, "text/html", "https://img.example/limited.jpg") }
  );
  assert.equal(broken.status, STATUS.BROKEN);
  assert.equal(blocked.status, STATUS.BLOCKED);
});

test("thumbnail must return an image content type", async () => {
  const result = await validateOneTarget(
    { url: "https://img.example/wrong.html", roles: ["thumbnail"] },
    { fetchImpl: async () => fakeResponse(200, "text/html", "https://img.example/wrong.html") }
  );
  assert.equal(result.status, STATUS.WRONG_CONTENT_TYPE);
});

test("viewer pages with challenge HTML are blocked without bypass", async () => {
  let calls = 0;
  const result = await validateOneTarget(
    { url: "https://viewer.example/photo/1", roles: ["original-viewer"] },
    {
      fetchImpl: async (url, options) => {
        calls++;
        if (options.method === "HEAD") return fakeResponse(200, "text/html", url);
        return fakeResponse(200, "text/html", url, "Please verify you are human before continuing");
      }
    }
  );
  assert.equal(calls, 2);
  assert.equal(result.status, STATUS.BLOCKED);
});

test("viewer pages with ordinary public HTML are available", async () => {
  const result = await validateOneTarget(
    { url: "https://viewer.example/photo/2", roles: ["original-viewer"] },
    {
      fetchImpl: async (url, options) => options.method === "HEAD"
        ? fakeResponse(200, "text/html", url)
        : fakeResponse(200, "text/html", url, "<html><title>Image page</title></html>")
    }
  );
  assert.equal(result.status, STATUS.AVAILABLE);
});

test("insecure final redirects are blocked", async () => {
  const result = await validateOneTarget(
    { url: "https://img.example/photo.jpg", roles: ["thumbnail"] },
    { fetchImpl: async () => fakeResponse(200, "image/jpeg", "http://legacy.example/photo.jpg") }
  );
  assert.equal(result.status, STATUS.BLOCKED);
});
