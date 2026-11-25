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

The Pages Function in `functions/_middleware.js` protects every route, including static assets.

Set these **encrypted production environment variables** in Cloudflare Pages before enabling any deployment:

- `GALLERY_USERNAME`: a unique login name.
- `GALLERY_PASSWORD`: a long, unique password (at least 24 random characters).

If either variable is missing, the middleware returns HTTP 503 and does not serve the gallery. Anonymous or incorrect logins receive HTTP 401. Authenticated responses are marked private/no-store and noindex.

Use these Pages build settings:

- Root directory: `08_BUILD/tokyodoll-gallery`
- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: `feature/tokyodoll-gallery-index` only after the credentials are configured.

Do not enable preview deployments until equivalent encrypted variables and access controls are configured for the preview environment. Do not merge this pull request or enable a production deployment until an unauthenticated test returns HTTP 401 (or 503 when secrets are intentionally absent) and a valid login returns the gallery.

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
