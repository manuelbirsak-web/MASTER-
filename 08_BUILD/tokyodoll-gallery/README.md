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

The stable Production hostname `tokyodoll-gallery.pages.dev` is protected by the existing Cloudflare Access application. Deployment verification is performed only against the stable Production hostname; deployment previews are not used.

The Pages middleware verifies the signed `Cf-Access-Jwt-Assertion` on every request against the configured team's JWKS, exact issuer and application AUD. Missing configuration, missing tokens, invalid signatures, wrong audiences and expired tokens fail closed before the app is served. This validates Cloudflare Access; it does not add a second login layer.

Set these Pages environment variables for the corresponding deployment environment:

- `CF_ACCESS_TEAM_DOMAIN`: `https://<your-team-name>.cloudflareaccess.com`
- `CF_ACCESS_AUD`: the AUD tag of the Cloudflare Access application protecting the Production hostname.

These variables belong to the **Production** environment. Preview environment variables are not used.

Cloudflare Pages build settings:

- Root directory: `08_BUILD/tokyodoll-gallery`
- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: `Main`

The `npm run build` command runs the package's `prebuild` test suite before generating the catalog and Vite output. Only changes merged into `Main` trigger the Production deployment. Pull-request deployment previews are not used.

The browser provides two views over the same normalized catalogue: a set overview and one flat, paginated image gallery across all sets. The image gallery scans catalogue chunks with bounded concurrency, retains compact image metadata and renders only 60 lazy-loaded thumbnails per page. Model, set, source, additions-to-existing-sets/new-sets and text-search filters apply across the complete image collection. Supplementary photo records are classified against the immutable set baseline, so new photos added to an already-known set are visibly marked and filterable. Exact duplicate image URLs remain deduplicated while source provenance is retained for source filtering.

Post-deployment owner checks include Cloudflare Access email-OTP and iPhone Safari verification.

## Additive multi-source ingestion

ViperGirls sources use the same crawler, but the manual workflow writes to an isolated per-source staging directory and uploads an artifact. It does not mutate the canonical catalog or production site.

For a source registered to one exact post, the URL must include `?p=POST_ID` and the matching `--post-id`. The registry also pins the expected model and set, so unrelated posts on a mixed collection page cannot enter the TokyoDoll catalog.

```bash
node crawler/cli.js --url "https://vipergirls.to/threads/THREAD/?p=POST_ID" --source-id "registered-source-id" --post-id "POST_ID" --start 1 --end 1 --output "./staging/registered-source-id/data" --public-output "./staging/registered-source-id/public/data"
```

The crawler stores a separate checkpoint per source ID and retains `sourceId`, `sourceThread`, `sourcePost` and `sourcePageUrl`. The build step removes exact duplicate original-image URLs within the same normalized model/set and preserves the duplicate provenance on the surviving record. It does not collapse matching URLs across different model/set identities.

The manual workflow requires explicit `enable_crawl=true`, runs tests first, and uploads the isolated staging result. Review source provenance, image counts and duplicate records before merging any staging data into the canonical catalog. Shared `data/` and `public/data/` paths remain available for an explicitly reviewed canonical build; the workflow does not use them.

The crawler refuses disabled sources, explicit robots disallow rules, login/CAPTCHA/anti-bot challenges and unexpected page layouts. Public ViperGirls TokyoDoll threads are enabled; Public image thumbnails/viewer links are indexed; premium-download archive links are not imported.

When the crawler is explicitly run against the shared catalog paths, it loads the existing chunk manifest before appending. Isolated staging runs start in their own per-source directory and leave the canonical catalog unchanged.
## Review queue

Unclassified records, records marked `needs-review`, and metadata conflicts are excluded from the main gallery and listed under **Ter beoordeling**. The queue is metadata-only and shows the reason and source provenance. Nothing is automatically promoted.

## Adding another source

Public metadata/link indexing and external image embedding are separate checks; neither requires the gallery to copy or host image files. A source is admitted based on explicit owner approval and its enabled entry in the source registry. The crawler still does not bypass login, CAPTCHA, paywalls, rate limits or anti-bot controls. Exact registered source and post identity are retained for correct attribution and safe link handling.

Record the owner's approval and exact source/post identity in `crawler/source-registry.json`. Do not bypass authentication, paywalls, CAPTCHA, rate limits or anti-bot controls. Do not import premium-download archive links. The current gallery indexes publicly rendered thumbnails/viewer URLs and does not copy or rehost image files.


## Official sample previews and source links

Official update records include the publicly exposed sample thumbnail URL and the corresponding official sample-page URL. The gallery loads the thumbnail directly from the publisher's HTTPS host and opens the official sample page as the source destination. It does not download, copy, rehost, cache or proxy media. These sample previews remain distinct from the archive's full photo-set records; a sample preview is not represented as a complete set.


## Website source directory — 2026-12-06

The gallery UI includes a private source directory for the existing ViperGirls archive thread, additional ViperGirls discovery, and official TOKYODOLL.tv updates. These are outbound source links, not imported media or indexed records.

No thumbnails or media are copied, cached, embedded, proxied or hosted by this directory. Sources whose operational admission gates remain incomplete are clearly labelled as external and not yet indexed. The TeensBay source remains excluded.

## Personal collection — account-synchronized favorites and saved source links

The gallery keeps an immediate local copy in browser localStorage and synchronizes the personal library to the Cloudflare D1 database through the same-origin `/api/library` Pages Function. The function independently verifies the signed Cloudflare Access JWT and keys each record by the stable Access subject; the browser never supplies an identity key. This makes favorites and saved source links available in Safari and other browsers after the same Access account signs in. On first sync, local and remote favorites are merged so the existing Safari collection is not overwritten by an empty browser store. The D1 database is restricted to the EU jurisdiction. The production Pages project binds it as `PERSONAL_LIBRARY`; no preview binding is configured or used. If the API is temporarily unavailable, localStorage remains the fallback and the UI reports that synchronization is unavailable. Saved source URLs remain restricted to HTTPS and the registered source hosts. These personal links do not import, copy, proxy, cache, or host third-party media and do not bypass source admission gates.

## Current integration candidate

The integration candidate normalizes model/set identity across official updates and archive records, opens matching photo sets directly in the internal viewer, labels complete, partial and preview-only sets, migrates existing favorites, indexes 432 public image references from five exact ViperGirls posts, and removes exact duplicate original-image URLs within each model/set while retaining duplicate provenance. The current source audit identifies 40 unique official sets: 37 complete, one with 96/100 images, and two preview-only sets (7/100 and 4/200). Premium archive links are not imported. Release approval is subject to automated tests, independent CRITIC, GUARDIAN and direct Production verification. Preview is not used for this project.

## Releasecontrole

Voer vanuit deze map `npm ci` en `npm run build` uit met Node.js en Python 3. Dezelfde opdracht draait bij de productiebuild op Cloudflare Pages. De build voert de regressietests en syntaxcontroles uit, bouwt de catalogus en frontend, meet de collectie-uitbreiding en start de onafhankelijke audit. Een mislukte controle stopt de build. De resultaten staan in `data/release-report.json` en `data/critic-review.json`.


## GirlsReleased Batch 1 — static first-class integration

The reviewed Batch 1 is stored as the immutable compressed input `data/girlsreleased-batch1.json.xz` (71,788 bytes; SHA-256 `f2784058e9e0720607a4a30c294b38fa45935da7ba1ea1abb66740f6c2cc32b3`). The prebuild step verifies the exact bytes, decompresses the payload and validates 72 unique set IDs and 12,503 unique photo IDs. The catalog builder independently validates source identities and HTTPS Pixhost/IMX thumbnail-to-viewer URL pairs before adding the records.

All imported records enter the existing normalized set index and chunked catalog. GirlsReleased-backed cards retain the same thumbnail presentation as other sources, carry a visible GirlsReleased badge and expose the exact GirlsReleased set page as a separate source destination. Opening a card continues to use the internal gallery viewer; each photo retains its original external destination URL (Pixhost direct image or IMX viewer). The importer is static and makes no live GirlsReleased API calls. Media is not copied, rehosted, cached or proxied.

The compressed payload is required for a production build. A missing, truncated, altered or invalid batch fails the build; the previous successful Cloudflare Production deployment remains the last known-good release. Production continues to use the native Cloudflare Pages Git integration on `Main`, with no GitHub Actions and no Preview-based acceptance.
