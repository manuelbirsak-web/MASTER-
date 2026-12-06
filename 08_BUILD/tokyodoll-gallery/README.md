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

Configure the existing Cloudflare Access application/policy on the stable production hostname `tokyodoll-gallery.pages.dev`. Permit only the intended email identity. Do not expose an unprotected Pages alias. Preview and deployment-specific hostnames are outside the authorized workflow.

The Pages middleware also verifies the signed `Cf-Access-Jwt-Assertion` on every request against the configured team's JWKS, exact issuer and application AUD. Missing configuration, missing tokens, invalid signatures, wrong audiences and expired tokens fail closed before the app is served. This validates Cloudflare Access; it does not add a second login layer.

Set these Cloudflare Pages environment variables for **Production only** (the active production deployment). The middleware also contains a narrowly scoped fallback for the known Production issuer and AUD on the stable production hostname, so a missing Pages binding does not produce the configuration 503:

- `CF_ACCESS_TEAM_DOMAIN`: `https://<your-team-name>.cloudflareaccess.com`
- `CF_ACCESS_AUD`: the application's AUD tag from Zero Trust → Access controls → Applications → your app → Additional settings

Use the existing production Access application/policy and its production hostname. The Production fallback does not bypass Access: it still requires a valid signed `Cf-Access-Jwt-Assertion` matching the exact issuer and Production AUD. Requests without a token receive 401; invalid tokens receive 403. The fallback is disabled on every other hostname. **TokyoDoll Gallery is production-only by explicit user instruction: do not configure, deploy, test, or request actions in Preview. Preview is not a release prerequisite or fallback.**

Use these Pages build settings:

- Root directory: `08_BUILD/tokyodoll-gallery`
- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: keep disabled until the release gates below pass.

The browser scans one catalog chunk at a time and retains only the 60 results for the current page. Model and set filters, text search and result counts are computed across the complete chunk set.

Do not merge or enable production until anonymous requests to every hostname are redirected to Cloudflare Access; an authorized session loads the complete catalog; mobile browsing, filtering and pagination pass; and MASTER validation, independent CRITIC and GUARDIAN release checks pass.

## Additive multi-source ingestion

ViperGirls sources use the same crawler and append to the **same catalog**. There is no separate per-source catalog and no mandatory merge step. Run sources sequentially so each run can safely update the shared manifest and chunks.

```bash
npm run crawl -- \
  --url "https://source.example/thread/" \
  --source-id "registered-source-id" \
  --start 1 --end 10 \
  --output "./data" \
  --public-output "./public/data"
```

The crawler stores a separate checkpoint per source ID, appends every extracted record (including duplicates), and retains `sourceId`, `sourceThread`, `sourcePost` and `sourcePageUrl`. Duplicate cleanup is deliberately deferred to a later catalog-wide maintenance step. Do not run two crawlers simultaneously against the shared catalog.

The crawler refuses unregistered or disabled sources, mismatched hosts, inaccessible/disallowing robots policies, login/CAPTCHA/anti-bot challenges and unexpected page layouts. It does not bypass access controls or download image files. ViperGirls ingestion remains disabled until its applicable source rules and access policy are fully verified. This is an access/safety gate, not a separate merge workflow.

The historical 81,826-record catalog is loaded from its existing chunk manifest before appending. Do not use `--force` unless intentionally resetting that source's checkpoint; it does not reset the shared catalog.

## Review queue

Unclassified records, records marked `needs-review`, and metadata conflicts are excluded from the main gallery and listed under **Ter beoordeling**. The queue is metadata-only and shows the reason and source provenance. Nothing is automatically promoted.

## Adding another source

Public metadata/link indexing and external image embedding are separate checks; neither requires the gallery to copy or host image files. A source may be admitted when it is publicly reachable without bypass, its terms have been reviewed and do not prohibit the intended indexing/linking, robots policy allows the crawl, external embedding is permitted by the host, and adult provenance is verified for the specific material. An explicit permission letter is not treated as a universal prerequisite where the source's published rules already allow the intended public linking/indexing.

Record each check in `crawler/source-registry.json`. A public category or an 18+ site banner alone is not proof that every item is adult. Sources with mixed or unclear age contexts are excluded. Never bypass login, CAPTCHA, rate limits, paywalls or anti-bot controls. Never download, mirror, rehost or proxy image files.


## Official source-only set references

The public manifest may include a separate chunk of metadata-only references to official TOKYODOLL.tv sample pages. These entries contain the public model/set label, publication date, content type, and official sample-page URL only. No sample image, thumbnail, video, or downloadable media is copied or hosted. The gallery renders these records as source-link cards and opens the official sample page in a new tab. Keep these records distinct from image-link records; do not treat a source-page URL as a direct image or viewer URL. The official site states that access is for adults and its legal page contains an 18+ record-keeping compliance statement. Its terms also restrict use of site material to personal use, so this integration is metadata-only and intended for the access-controlled personal gallery; do not republish or redistribute source media.


## Website source directory — 2026-12-05

The gallery UI includes a private source directory for the existing ViperGirls archive thread, additional ViperGirls discovery, and official TOKYODOLL.tv updates. These are outbound source links, not imported media or indexed records.

No thumbnails or media are copied, cached, embedded, proxied or hosted by this directory. Sources whose operational admission gates remain incomplete are clearly labelled as external and not yet indexed. The TeensBay source remains excluded.

## Personal collection — favorites and saved source links

The gallery provides one in-site favorites view and a personal list of saved source URLs. Favorites and manually saved links are stored in the current browser's local storage (Safari on the iPhone); they are not synchronized across devices or accounts. Saved source URLs are restricted to HTTPS and the registered source hosts. These personal links do not import, copy, proxy, cache, or host third-party media and do not bypass source admission gates.

## Current integration candidate

The consolidated in-site favorites and personal source library implementation is included in this integration candidate. Release approval remains subject to the gates in this document; a successful preview is not production authorization.


## Production-only incident handling — 2026-12-06

The user explicitly rejected any further work in the Preview environment and authorized direct final production release. This instruction is binding for all subsequent TokyoDoll Gallery work unless the user explicitly changes it.

A production request returned HTTP 503 with the exact body `Cloudflare Access verification is not configured.`. The Pages middleware returns this response when the runtime does not receive `CF_ACCESS_TEAM_DOMAIN` and/or `CF_ACCESS_AUD`. This is a production runtime configuration/binding issue; a successful GitHub build or deployment status does not prove that the Access environment variables are present at runtime or that the authenticated gallery works.

Operational requirements:
1. Work only against the active Cloudflare Pages **Production** environment and its configured production hostname.
2. Do not open, configure, deploy, test, or request user action in Preview.
3. Preserve Cloudflare Access as the sole authentication layer. Never remove or bypass JWT verification, disable Access, expose an unprotected Pages alias, or weaken fail-closed behavior.
4. Verify the exact production values for `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD` in the active Production runtime configuration. Do not assume values are bound merely because they were previously entered or discussed.
5. Redeploy the production branch after any Production environment-variable change, then verify both anonymous denial and an authorized authenticated session against the production URL.
6. GitHub repository access cannot read Cloudflare Pages environment variables or change Cloudflare Zero Trust/Pages account settings unless an explicitly connected Cloudflare capability is available. Record this as an external capability boundary; never claim it was changed without provider-side evidence.
7. Do not mark the incident resolved on the basis of CI, a deployment status, or a build artifact alone. Require a successful production HTTP response and authenticated gallery E2E evidence.

Known incident evidence: on 2026-12-06 the user's iPhone Safari screenshot showed the HTTP response body `Cloudflare Access verification is not configured.` at the Pages hostname. The user had previously supplied the Cloudflare team domain and production AUD in project history; do not ask for those values again without first searching the canonical records. Do not copy credential-like values into public documentation.


## Production Access runtime correction — 2026-12-06

The stable Production hostname is `tokyodoll-gallery.pages.dev`. Its existing Access identifiers are:
- Team issuer: `https://tokyodoll-gallery-pages.cloudflareaccess.com`
- Production application AUD: `50062be92344f1aec3624da8e5068f0544843029fe16c396c0fff81b73dc3378`

The middleware uses these public issuer/audience identifiers as a fallback only when both Pages environment bindings are absent and the request hostname exactly equals the stable Production hostname. This is not an authentication bypass: every request must still present a valid RS256-signed Cloudflare Access JWT with the exact issuer, Production audience, subject and email. Missing JWT returns 401; invalid JWT returns 403. No fallback is applied to Preview or deployment-specific hostnames, which remain fail-closed.

The identifiers are public validation parameters, not secrets. Do not place API tokens or private credentials in source control.
