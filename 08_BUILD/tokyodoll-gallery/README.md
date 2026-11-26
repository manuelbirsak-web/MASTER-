# TokyoDoll Gallery Index

Standalone metadata/link index for the source forum thread. The application does not download, host, cache, proxy, or republish image files. Each thumbnail opens the original direct-image URL in a new tab.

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

The browser now scans one catalog chunk at a time and retains only the 60 results for the current page. This avoids loading all 81,826 catalog records into iPhone/iPad memory. Model and set filters, text search and result counts are computed across the complete chunk set.

Do not merge or enable production until: anonymous requests to every hostname are redirected to Cloudflare Access; an authorized session loads the complete catalog; mobile browsing, filtering and pagination pass; and MASTER validation, independent CRITIC and GUARDIAN release checks pass.

## Crawler

```bash
# One-page dry run; does not write catalog/checkpoint data
npm run crawl -- --start 38 --end 38 --dry-run

# Full thread; resumes from recorded completed pages
npm run crawl -- --start 1 --end 39

# Tune request spacing, timeout, retry count and output folder
npm run crawl -- --start 1 --end 39 --delay-ms 2500 --timeout-ms 30000 --retries 2 --output ./data
```

The crawler processes one page at a time, scopes extraction to forum post bodies, and accepts only direct image-file URLs as originals. Viewer/album pages and images outside post bodies are excluded. It records metadata, source post/page links, catalog entries, checkpoints and a crawl log. Writes are atomic.

Defaults: 1.8-second delay between pages, 25-second timeout and up to two retries for transient network/5xx errors. HTTP 401/403/429, CAPTCHA, anti-bot challenges, unexpected page layouts and pages with no extracted post images stop the crawl. It does not attempt to bypass login, access restrictions, rate limits or challenges.

Use `--force` only when intentionally resetting an output directory whose existing catalog/checkpoint belongs to another thread. The crawler never downloads image bytes.


## Review queue
Records without a reliable model/set classification, records marked `needs-review`, and records with conflicting metadata are excluded from the main gallery and listed under **Ter beoordeling**. The queue is metadata-only: it shows the reason and source provenance, without rendering thumbnails or direct image URLs. Nothing is automatically promoted from this queue.

## Adding another source
Additional threads and alternative forums must first pass the source registry's fail-closed approval checks. Public accessibility or an adult-content label alone is not permission to index or embed content. Verify source-specific terms, indexing/linking permission and adult-content provenance before enabling a source. Never bypass login, CAPTCHA, rate limits, paywalls or anti-bot controls.
