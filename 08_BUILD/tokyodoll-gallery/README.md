# TokyoDoll Gallery Index

Private source-based gallery. The current implementation loads public thumbnails and image-viewer URLs from their original hosts; it does not copy or rehost image files. This is the selected implementation, not a universal source-admission restriction. Premium-download archive links remain excluded under the user's source rules.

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

ViperGirls sources use the same crawler, but the manual workflow writes to an isolated per-source staging directory and uploads an artifact. It does not mutate the canonical catalog or production site.

For a source registered to one exact post, the URL must include `?p=POST_ID` and the matching `--post-id`. The registry also pins the expected model and set, so unrelated posts on a mixed collection page cannot enter the TokyoDoll catalog.

```bash
node crawler/cli.js --url "https://vipergirls.to/threads/THREAD/?p=POST_ID" --source-id "registered-source-id" --post-id "POST_ID" --start 1 --end 1 --output "./staging/registered-source-id/data" --public-output "./staging/registered-source-id/public/data"
```

The crawler stores a separate checkpoint per source ID and retains `sourceId`, `sourceThread`, `sourcePost` and `sourcePageUrl`. The build step removes exact duplicate original-image URLs within the same normalized model/set and preserves the duplicate provenance on the surviving record. It does not collapse matching URLs across different model/set identities.

The manual workflow requires explicit `enable_crawl=true`, runs tests first, and uploads the isolated staging result. Review source provenance, model/set identity, image counts and duplicate records before merging any staging data into the canonical catalog. Shared `data/` and `public/data/` paths remain available for an explicitly reviewed canonical build; the workflow does not use them.

The crawler refuses unregistered or disabled sources, mismatched hosts, explicit robots disallow rules, login/CAPTCHA/anti-bot challenges and unexpected page layouts. A robots.txt 404/410 is treated as an absent policy file under RFC 9309; 401/403 and server errors remain fail-closed. It does not bypass access controls. User-approved public ViperGirls TokyoDoll threads are enabled; the user's explicit assumption that TokyoDoll models are 18+ is recorded as user-assumed, not misrepresented as independent per-item verification. Public image thumbnails/viewer links are indexed; premium-download archive links are not imported.

When the crawler is explicitly run against the shared catalog paths, it loads the existing chunk manifest before appending. Isolated staging runs start in their own per-source directory and leave the canonical catalog unchanged.
## Review queue

Unclassified records, records marked `needs-review`, and metadata conflicts are excluded from the main gallery and listed under **Ter beoordeling**. The queue is metadata-only and shows the reason and source provenance. Nothing is automatically promoted.

## Adding another source

Public metadata/link indexing and external image embedding are separate checks; neither requires the gallery to copy or host image files. A source may be admitted when it is publicly reachable without bypass, its applicable rules have been reviewed, indexing is not disallowed, and the requested image links are publicly rendered. A separate written permission letter is not a universal prerequisite; user approval and source-specific rules are recorded separately. For TokyoDoll-branded material, the user explicitly instructed that models may be assumed 18+; the registry records this as `user-assumed`, not as independent verification. This assumption does not extend to other brands or sources.

Record each check in `crawler/source-registry.json`. A missing robots.txt (404/410) is not an invented prohibition; explicit disallow rules, authentication failures, paywalls, CAPTCHA, rate limits and anti-bot challenges remain respected. Do not import premium-download archive links. The current gallery indexes publicly rendered thumbnails/viewer URLs and does not copy or rehost image files.


## Official source-only set references

The public manifest may include a separate chunk of metadata-only references to official TOKYODOLL.tv sample pages. These entries contain the public model/set label, publication date, content type, and official sample-page URL only. No sample image, thumbnail, video, or downloadable media is copied or hosted. The gallery renders these records as source-link cards and opens the official sample page in a new tab. Keep these records distinct from image-link records; do not treat a source-page URL as a direct image or viewer URL. The official site states that access is for adults and its legal page contains an 18+ record-keeping compliance statement. Its terms also restrict use of site material to personal use, so this integration is metadata-only and intended for the access-controlled personal gallery; do not republish or redistribute source media.


## Website source directory — 2026-12-06

The gallery UI includes a private source directory for the existing ViperGirls archive thread, additional ViperGirls discovery, and official TOKYODOLL.tv updates. These are outbound source links, not imported media or indexed records.

No thumbnails or media are copied, cached, embedded, proxied or hosted by this directory. Sources whose operational admission gates remain incomplete are clearly labelled as external and not yet indexed. The TeensBay source remains excluded.

## Personal collection — favorites and saved source links

The gallery provides one in-site favorites view and a personal list of saved source URLs. Favorites and manually saved links are stored in the current browser's local storage (Safari on the iPhone); they are not synchronized across devices or accounts. Saved source URLs are restricted to HTTPS and the registered source hosts. These personal links do not import, copy, proxy, cache, or host third-party media and do not bypass source admission gates.

## Current integration candidate

The integration candidate normalizes model/set identity across official updates and archive records, opens matching photo sets directly in the internal viewer, labels complete, partial, preview-only and source-only sets, migrates existing favorites, indexes 712 public image references from seven exact ViperGirls posts, and removes exact duplicate original-image URLs within each model/set while retaining duplicate provenance. A complete curated post takes precedence over an older archive copy of the same model/set, preventing cross-host duplicate sequences; the superseded record count is retained in the manifest. The current source audit identifies 44 unique official sets: 40 complete, one with 96/100 images, two preview-only sets (7/100 and 4/200), and one source-only set (Glafira E Set 014B) for which no public full-image sequence was found. Premium archive links are not imported. Release approval remains subject to automated tests, live preview validation and the production release gates; a successful build is not production authorization.
