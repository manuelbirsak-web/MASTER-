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

The Pages middleware also verifies the signed `Cf-Access-Jwt-Assertion` on every request against the configured team's JWKS, exact issuer and application AUD. Missing configuration, missing tokens, invalid signatures, wrong audiences and expired tokens fail closed before the app is served. This validates Cloudflare Access; it does not add a second login layer.

Set these Cloudflare Pages environment variables for **both Preview and Production**:

- `CF_ACCESS_TEAM_DOMAIN`: `https://<your-team-name>.cloudflareaccess.com`
- `CF_ACCESS_AUD`: the application's AUD tag from Zero Trust → Access controls → Applications → your app → Additional settings

Use the same Access application/policy for the hostnames that should share the same identity and audience. The deployment remains unavailable (HTTP 503) until the verification variables are configured.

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

Every source, including the historical ViperGirls thread, must be registered and pass every fail-closed registry gate; there is no legacy bypass. An approved registry entry must include `termsEvidenceUrl`, `termsReviewedAt`, `termsReviewer`, `robotsEvidenceUrl`, `robotsCheckedAt` (no older than seven days), `embedEvidenceUrl` and `embedReviewedAt`. The crawler also fetches the live HTTPS `robots.txt` and checks every requested page before it starts. Both output paths must remain inside `staging/<source-id>/`; production output is refused. Every parsed item records its `sourceId`. Staging output is not automatically merged into the production manifest. Cross-source URL deduplication and item-level adult-provenance review must be completed before a controlled catalog merge.

Page chunks use five-digit page numbers and support page numbers through 10,000. The existing production manifest and its 81,826 records are not changed by staging runs.

## Crawler

```bash
npm run crawl -- \
  --url "https://approved.example/thread/" \
  --source-id "approved-source-id" \
  --start 1 --end 10 \
  --output "./staging/approved-source-id/data" \
  --public-output "./staging/approved-source-id/public/data" \
  --dry-run
```

Every crawl, including the historical ViperGirls thread, requires a registered source with every fail-closed approval gate satisfied. There is no legacy bypass. Before requesting thread pages, the crawler fetches the registered host's HTTPS `robots.txt` and checks every requested page for the exact `TokyoDollGalleryIndex/1.1` user agent. A missing, inaccessible or disallowing robots policy blocks the run. Terms, indexing and embedding reviews must have dated, attributed HTTPS evidence in the source registry. All output remains isolated under `staging/<source-id>/`; the production catalog is never a crawler output.

The crawler processes one page at a time, scopes extraction to forum post bodies, and accepts only direct image-file URLs as originals. Viewer/album pages and images outside post bodies are excluded. It records metadata, source post/page links, catalog entries, checkpoints and a crawl log. Writes are atomic. It never downloads image bytes.

HTTP 401/403/429, CAPTCHA, anti-bot challenges, unexpected page layouts and pages with no extracted post images stop the crawl. It does not bypass login, access restrictions, rate limits or challenges.

## Review queue

Unclassified records, records marked `needs-review`, and metadata conflicts are excluded from the main gallery and listed under **Ter beoordeling**. The queue is metadata-only and shows the reason and source provenance. Nothing is automatically promoted.

## Adding another source

Public metadata/link indexing and external image embedding are separate checks; neither requires the gallery to copy or host image files. A source may be admitted when it is publicly reachable without bypass, its terms have been reviewed and do not prohibit the intended indexing/linking, robots policy allows the crawl, external embedding is permitted by the host, and adult provenance is verified for the specific material. An explicit permission letter is not treated as a universal prerequisite where the source's published rules already allow the intended public linking/indexing.

Record each check in `crawler/source-registry.json`. A public category or an 18+ site banner alone is not proof that every item is adult. Sources with mixed or unclear age contexts are excluded. Never bypass login, CAPTCHA, rate limits, paywalls or anti-bot controls. Never download, mirror, rehost or proxy image files.

## Controlled staging merge

The merge utility creates a **new staging preview only**. It never writes to `public/data` or replaces the production manifest.

1. Keep each source's crawler output isolated at `staging/<source-id>/data/catalog.json`.
2. Keep source-level gates in `crawler/source-registry.json` set to fully approved. A site-wide 18+ label is not item-level evidence.
3. Create a material review file with this shape:

```json
{
  "items": [{
    "originalUrl": "https://images.example/item.jpg",
    "subjectName": "Exact model name from the catalog record",
    "identityMatch": true,
    "evidenceScope": "specific-subject",
    "status": "verified",
    "subjectAge": "18+",
    "evidenceType": "official-profile",
    "evidenceUrl": "https://source.example/model/profile",
    "reviewedAt": "2026-11-26T10:00:00Z",
    "reviewer": "reviewer-id",
    "rationale": "A specific, reliable source explicitly confirms the depicted subject is an adult."
  }]
}
```

Accepted evidence types are `official-profile`, `verified-document` and `reliable-editorial-source`. Evidence must be bound to the exact catalog model name, explicitly attest identity match and specific-subject scope, and be HTTPS, dated, attributed and accompanied by a substantive rationale. A general profile or category statement without subject-to-record matching is insufficient. Missing, invalid or ambiguous evidence blocks that item. No age is inferred from labels, appearance, category placement or neighbouring posts.

Run the merge from this package directory:

```bash
node crawler/catalog-merge.js \
  --base-catalog ./public/data/catalog.json \
  --staging-root ./staging \
  --source-ids approved-source-id \
  --material-reviews ./staging/material-reviews.json \
  --output ./staging/merge-preview/catalog.json
```

The base input may be a full catalog with an `items` array or the current chunk manifest. The tool retains all base records, deduplicates new records by normalized original image URL, records all source provenance and sends metadata disagreements to the conflict report without silently replacing existing model/set metadata. It emits a separate JSON report next to the preview. Source approval and per-item adult provenance are both mandatory for every new item. Production publication remains a separate, explicitly reviewed release step.
