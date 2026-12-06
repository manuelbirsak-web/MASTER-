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

## Additive multi-source ingestion

Both approved sources use the same crawler and append to the **same catalog**. There is no separate per-source catalog and no mandatory merge step. Run sources sequentially so each run can safely update the shared manifest and chunks.

```bash
npm run crawl -- \
  --url "https://source.example/thread/" \
  --source-id "registered-source-id" \
  --start 1 --end 10 \
  --output "./data" \
  --public-output "./public/data"
```

The crawler stores a separate checkpoint per source ID, appends every extracted record (including duplicates), and retains `sourceId`, `sourceThread`, `sourcePost` and `sourcePageUrl`. Duplicate cleanup is deliberately deferred to a later catalog-wide maintenance step. Do not run two crawlers simultaneously against the shared catalog.

The crawler refuses unregistered or disabled sources, mismatched hosts, inaccessible/disallowing robots policies, login/CAPTCHA/anti-bot challenges and unexpected page layouts. It does not bypass access controls or download image files. The current ViperGirls and Models Heaven registry entries remain disabled until the source's public access and applicable rules can be verified. This is an access/safety gate, not a separate merge workflow.

The historical 81,826-record catalog is loaded from its existing chunk manifest before appending. Do not use `--force` unless intentionally resetting that source's checkpoint; it does not reset the shared catalog.

## Review queue

Unclassified records, records marked `needs-review`, and metadata conflicts are excluded from the main gallery and listed under **Ter beoordeling**. The queue is metadata-only and shows the reason and source provenance. Nothing is automatically promoted.

## Adding another source

Public metadata/link indexing and external image embedding are separate checks; neither requires the gallery to copy or host image files. A source may be admitted when it is publicly reachable without bypass, its terms have been reviewed and do not prohibit the intended indexing/linking, robots policy allows the crawl, external embedding is permitted by the host, and adult provenance is verified for the specific material. An explicit permission letter is not treated as a universal prerequisite where the source's published rules already allow the intended public linking/indexing.

Record each check in `crawler/source-registry.json`. A public category or an 18+ site banner alone is not proof that every item is adult. Sources with mixed or unclear age contexts are excluded. Never bypass login, CAPTCHA, rate limits, paywalls or anti-bot controls. Never download, mirror, rehost or proxy image files.


## Official source-only set references

The public manifest may include a separate chunk of metadata-only references to official TOKYODOLL.tv sample pages. These entries contain the public model/set label, publication date, content type, and official sample-page URL only. No sample image, thumbnail, video, or downloadable media is copied or hosted. The gallery renders these records as source-link cards and opens the official sample page in a new tab. Keep these records distinct from image-link records; do not treat a source-page URL as a direct image or viewer URL. The official site states that access is for adults and its legal page contains an 18+ record-keeping compliance statement. Its terms also restrict use of site material to personal use, so this integration is metadata-only and intended for the access-controlled personal gallery; do not republish or redistribute source media.


## Website source directory — 2026-12-05

The gallery UI includes a private source directory for the existing ViperGirls archive thread, additional ViperGirls discovery, the direct Models Heaven TokyoDoll forum category, and official TOKYODOLL.tv updates. These are outbound source links, not imported media or indexed records. The Models Heaven link points directly into its **Adult Content — 18+ Models Only → Softcore → TokyoDoll** category, not the site's mixed top-level forum index.

No thumbnails or media are copied, cached, embedded, proxied or hosted by this directory. Sources whose operational admission gates remain incomplete are clearly labelled as external and not yet indexed. The TeensBay source remains excluded.

## Personal collection — favorites and saved source links

The gallery provides one in-site favorites view and a personal list of saved source URLs. Favorites and manually saved links are stored in the current browser's local storage (Safari on the iPhone); they are not synchronized across devices or accounts. Saved source URLs are restricted to HTTPS and the registered source hosts. These personal links do not import, copy, proxy, cache, or host third-party media and do not bypass source admission gates.

## Current integration candidate

The consolidated in-site favorites and personal source library implementation is tracked in [PR #86](https://github.com/manuelbirsak-web/MASTER-/pull/86). Release approval remains subject to the gates in this document; a successful preview is not production authorization.
