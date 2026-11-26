# TokyoDoll Gallery Index

Standalone metadata/link index. The application does not download, host, cache, proxy, or republish image files. Thumbnail previews are loaded from their original host; opening a photo navigates to the original image destination.

## Development

```bash
npm install
npm run dev
```

## Build and tests

```bash
npm test
npm run build
```

## Private Cloudflare Pages deployment

Cloudflare Access is the **only authentication layer**. The Pages middleware adds private/no-store, noindex and browser hardening headers; it deliberately does not issue a second Basic Auth prompt.

Configure one Cloudflare Access application/policy to cover every hostname used by this project, including the active `*.pages.dev` preview hostname and any production/custom hostname. Permit only the intended email identity. Do not expose an unprotected Pages alias.

Use these Pages build settings:

- Root directory: `08_BUILD/tokyodoll-gallery`
- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: keep disabled until the release gates below pass.

The browser scans one catalog chunk at a time and retains only the 60 results for the current page. Model and set filters, text search and result counts are computed across the complete chunk set.

Do not merge or enable production until anonymous requests to every hostname are redirected to Cloudflare Access; an authorized session loads the complete catalog; mobile browsing, filtering and pagination pass; and MASTER validation, independent CRITIC and GUARDIAN release checks pass.

## Multi-source staging

Additional sources must never write into the production `public/data` directory. Each approved source receives isolated private state and published staging chunks:

```bash
npm run crawl -- \
  --url "https://approved.example/thread/" \
  --source-id "approved-source-id" \
  --start 1 --end 10 \
  --output "./staging/approved-source-id/data" \
  --public-output "./staging/approved-source-id/public/data" \
  --dry-run
```

The source must already be registered and pass every fail-closed registry gate. The crawler rejects additional-source runs unless both output paths are inside `staging/<source-id>/`; it refuses production output paths. Every newly parsed item records its `sourceId`. Staging output is not automatically merged into the production manifest. Cross-source URL deduplication and item-level adult-provenance review must be completed before a controlled catalog merge.

Page chunks use five-digit page numbers and support page numbers through 10,000. The existing production manifest and its 81,826 records are not changed by staging runs.

## Crawler

```bash
npm run crawl -- --start 38 --end 38 --dry-run
npm run crawl -- --start 1 --end 39
npm run crawl -- --start 1 --end 39 --delay-ms 2500 --timeout-ms 30000 --retries 2 --output ./data
```

The crawler processes one page at a time, scopes extraction to forum post bodies, and accepts only direct image-file URLs as originals. Viewer/album pages and images outside post bodies are excluded. It records metadata, source post/page links, catalog entries, checkpoints and a crawl log. Writes are atomic. It never downloads image bytes.

HTTP 401/403/429, CAPTCHA, anti-bot challenges, unexpected page layouts and pages with no extracted post images stop the crawl. It does not bypass login, access restrictions, rate limits or challenges.

## Review queue

Unclassified records, records marked `needs-review`, and metadata conflicts are excluded from the main gallery and listed under **Ter beoordeling**. The queue is metadata-only and shows the reason and source provenance. Nothing is automatically promoted.

## Adding another source

Public metadata/link indexing and external image embedding are separate checks; neither requires the gallery to copy or host image files. A source may be admitted when it is publicly reachable without bypass, its terms have been reviewed and do not prohibit the intended indexing/linking, robots policy allows the crawl, external embedding is permitted by the host, and adult provenance is verified for the specific material. An explicit permission letter is not treated as a universal prerequisite where the source's published rules already allow the intended public linking/indexing.

Record each check in `crawler/source-registry.json`. A public category or an 18+ site banner alone is not proof that every item is adult. Sources with mixed or unclear age contexts are excluded. Never bypass login, CAPTCHA, rate limits, paywalls or anti-bot controls. Never download, mirror, rehost or proxy image files.
