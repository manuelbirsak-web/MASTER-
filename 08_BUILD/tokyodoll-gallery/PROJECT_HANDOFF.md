# TokyoDoll Gallery — project handoff

Last verified: 2026-12-12

## Project identity
- Repository: `manuelbirsak-web/MASTER-`
- Production branch: `Main`
- App root: `08_BUILD/tokyodoll-gallery/`
- Cloudflare Pages project: `tokyodoll-gallery`
- Production hostname: `tokyodoll-gallery.pages.dev`
- Production build: `npm run build`; output: `dist`
- Cloudflare Pages is connected directly to GitHub. Do not use GitHub Actions or deployment previews.

## Non-negotiable project requirements
- GirlsReleased must be a first-class gallery source, visually equivalent to the other indexed sources: visible set cards/thumbnails, usable gallery entries, and working original-source destinations.
- Keep production builds static and deterministic. Never call the live GirlsReleased API during a build.
- Import only a complete, reviewed, immutable local batch. If transfer/validation is incomplete, retain the last known-good production catalog and do not activate a partial import.
- Do not copy/rehost media; the existing gallery displays public thumbnails and links to external image viewers/original hosts.
- Respect the existing README and DEPLOYMENT.md architecture. Cloudflare Access remains the sole authentication layer.

## Historical GitHub state — snapshot before the 2026-12-12 integration
- Main HEAD at the time of this historical snapshot: `b6d667d860de48ec15660352b4d5bc9a1753c467`
- Previous commit: `f34f109721e9b5a8d8a0dad6198878583e924d21`
- Recent commits restore verified direct GirlsReleased set destinations and test exact mappings.
- Current branch is unprotected; branch protection reports disabled.
- `data/girlsreleased-runtime-index.json` is only a placeholder/metadata index. It records batch 001, 72 sets and 12,503 photo references, and explicitly says the full payload is not in the production build.
- `scripts/build-catalog.js` currently imports canonical catalog, official updates, ViperGirls sets and ViperGirls full sets. It does not import GirlsReleased.
- `package.json` build is `node scripts/build-catalog.js && vite build`; prebuild runs tests/syntax checks; postbuild runs collection expansion and release validation.
- README confirms root directory, build command, output directory, Main production branch, no previews, and external-hosted thumbnails/viewer links.
- DEPLOYMENT.md confirms native Cloudflare Pages Git integration (no Actions) and two-phase static GirlsReleased import.

## Batch artifact supplied in this project conversation
- `/mnt/data/files/GirlsReleased-Batch1-Upload-Ready.zip`
- Contains an importer, importer tests, README and `data/girlsreleased-batch1.json.xz`.
- The normalized batch is reported as 72 sets / 12,503 photo references. The artifact has not yet been committed to the repository or imported into the canonical catalog.
- A separate `GirlsReleased Catalogus.zip` contains per-set text records and is available in the conversation uploads.
- Do not claim that batch 001 is deployed. It is not.

## Current implementation gap / next execution steps
1. Inspect the uploaded importer and its tests against the actual repository schema, source validation and current UI.
2. Transfer the complete compressed batch into the repository without truncation; verify its checksum and decompressed record counts.
3. Adapt the catalog builder to ingest GirlsReleased from the immutable local artifact, with idempotent IDs, provenance validation, thumbnailUrl and originalUrl; preserve all existing catalog entries.
4. Ensure source registry/source badges, set identity, set cards, gallery modal and original viewer links all treat GirlsReleased as a normal first-class source.
5. Run the full local test/build/release-validation suite. Do not push an unvalidated or partial catalog.
6. Commit to Main and verify the exact same SHA on a successful Cloudflare Production deployment. No GitHub Actions.

## Continuity rule
Before asking the user for information or files, inspect this handoff, current Main, README, DEPLOYMENT.md, relevant commits, and already attached artifacts. Do not ask the user to repeat facts or re-upload files already available in the conversation.


## Integration continuation — 2026-12-12

A reviewed GirlsReleased Batch 1 payload was found on the earlier branch `feat/girlsreleased-visual-catalog-batch1`, not on Production `Main`. The payload is 71,788 bytes and is pinned by SHA-256 `f2784058e9e0720607a4a30c294b38fa45935da7ba1ea1abb66740f6c2cc32b3`; its declared content is 72 sets and 12,503 unique photo references.

A selective integration candidate has been staged on `integration/girlsreleased-batch1-static-20261212`. It is based on the current Main handoff commit and includes the compressed batch, deterministic decompression/integrity validation, catalog ingestion, release/CRITIC checks and a focused builder regression test. The normalized set index now carries GirlsReleased source identity and exact set-page URL. The UI adds a GirlsReleased badge to every imported set card and exposes its direct source destination on both the card and internal viewer.

The candidate deliberately does **not** copy the old feature branch wholesale:
- GitHub Actions workflow changes are excluded.
- The current Main source-route fixes and current handoff are preserved.
- The Main implementation's HTTPS thumbnail validation is preserved.
- The native Cloudflare Pages Git integration remains the only production deployment route.
- No Preview URL is used.

Historical integration snapshot: `6cb43e6c3f4d06c18468b9b496a7f6faa7ef8060`. Main subsequently advanced with two handoff-only commits after `d30d3bc1ecab1542e1dba0c3225502ec9174e1fc`; rebase/merge review is still required before release. Earlier `1a9d7c84...`, `c3033b73...`, and `74047613...` pointers are historical.

**Validation state (2026-12-12 continuation):** payload/tree/branch-preservation checks passed. Static review confirms the prebuild checksum/schema gate, 12,503-record CRITIC assertions and GirlsReleased card/viewer source links. A further fail-closed guard rejects generated GirlsReleased IDs that collide with IDs already present in another source; the independent CRITIC checks all 12,503 GirlsReleased IDs for uniqueness and cross-source collisions, without imposing a new global-ID rule on legacy duplicate provenance. A follow-up audit found that cross-source deduplication also needs to retain GirlsReleased provenance. The builder now carries source host, original-kind and resolution-status metadata into duplicateRecords, exposes the GirlsReleased source link on the normalized set group, and counts deduplicated GirlsReleased records in the manifest. The CRITIC now audits both top-level and nested GirlsReleased records. A regression test covers this case. The full `npm ci` / `npm run build` / postbuild release validator has **not** been executed. Cloudflare Pages recognizes pushes to the integration branch but marks the resulting Preview deployment as skipped (`preview_deployments_disabled`); project configuration explicitly disables previews. Production remains on branch `Main`. No Preview URL was used for acceptance. Do not merge to `Main` or claim deployment until the exact candidate has passed the full test/build/release validator and a Production deployment is verified against the same commit SHA. Keep the existing Production catalog as the last known-good release until then.


## Cloudflare Access routing correction — carried forward from Main

- The stable production hostname `tokyodoll-gallery.pages.dev` is explicitly covered by the existing Access application **tokyodoll-gallery - Cloudflare Pages** (application ID `fb63447a-2b74-4897-b6b7-91e007cdefe9`).
- Preview/deployment-specific hostnames are not included. The account-wide **All Workers** application and its account-member allow policy remain unchanged.
- The existing email allow policy and identity-provider configuration were preserved. Do not disable Cloudflare Access globally, delete All Workers, or make the gallery public.
- Cloudflare API read-back confirmed the configured destinations and allow policy. Live external browser verification of the email OTP flow remains an owner-side check.

## Cloudflare Access routing — Main handoff updates reconciled

- A prior corrective attempt briefly added the wildcard destination `*.tokyodoll-gallery.pages.dev`. Because deployment previews are not used and must not be covered, that wildcard was removed.
- The final Access application **tokyodoll-gallery - Cloudflare Pages** (application ID `fb63447a-2b74-4897-b6b7-91e007cdefe9`) covers only the stable Production hostname `tokyodoll-gallery.pages.dev`. Preview/deployment-specific hostnames are excluded.
- The existing email allow policy and identity-provider configuration were preserved. The account-wide **All Workers** application and its account-member allow policy were not modified; other Workers retain their existing controls.
- Cloudflare API read-back confirmed the stable-hostname destination and unchanged gallery allow policy. A live external browser verification of the email OTP flow remains an owner-side check.
- Do not disable Cloudflare Access globally, delete All Workers, or make the gallery public to address a recurrence.

## AUTHORITATIVE CURRENT RELEASE STATE — 2026-12-12

This section supersedes the earlier historical statements above that say GirlsReleased is not committed, that full validation is outstanding, or that Main must not yet be updated. Those statements describe the pre-integration state only.

- **GirlsReleased Batch 1 is merged into `Main` and deployed to Production.** The immutable payload is `data/girlsreleased-batch1.json.xz` (71,788 bytes), SHA-256 `f2784058e9e0720607a4a30c294b38fa45935da7ba1ea1abb66740f6c2cc32b3`, with 72 sets and 12,503 photo references.
- The source is first-class in the gallery: cards retain thumbnails, display the GirlsReleased source badge, and link to the exact set page; the internal viewer retains the source link. Pixhost direct-image and IMX viewer semantics remain distinct. The batch is static metadata only; media is not rehosted.
- **Release validation passed:** 106/106 Node tests; independent CRITIC 19/19 checks; release checks including the Cloudflare asset-size gate. The built catalog contains 108,204 records in 133 page chunks, 657 set groups and 96 models, including all 12,503 GirlsReleased references.
- **Resolved deployment blocker:** Cloudflare Pages rejected the first generated `public/data/set-index.json` at 25.2 MiB (limit 25 MiB). The index now deduplicates search terms, stores only the lead thumbnail plus classification fields in `firstItem`, preserves combined model/set search phrases, and the release validator fails closed above 24 MiB. The final build passed.
- Latest `Main` commit: `054274a2f647f658aa69259de9308d8942e205c5` (`Preserve combined model and set search phrase`).
- Latest Cloudflare Production deployment: `10140678-421e-47bb-bbd8-a8cb913c9b19`, exact source SHA `054274a2f647f658aa69259de9308d8942e205c5`; queued, initialize, clone, build and deploy stages all succeeded. The project’s canonical latest deployment matches this SHA.
- Production branch remains `Main`; canonical domain is `https://tokyodoll-gallery.pages.dev`. Cloudflare Pages preview deployments remain disabled. The D1 `PERSONAL_LIBRARY` binding is configured for Production only; the account-synchronized favorites changes from the parallel Main work are preserved.
- No GitHub Actions workflow was used. No Vercel sandbox, paid runner, or Preview URL was used. The native Cloudflare Pages deployment used the existing bundled build route.

Operational rule: do not revert the index compaction or the 24 MiB release gate. Future catalog growth must stay within the Cloudflare 25 MiB per-file limit, with the current 1 MiB safety margin retained.

## Unified image gallery and additions filter — 2026-12-12

- The home view now opens **Alle afbeeldingen**: one flat, paginated gallery across all indexed sets. The **Sets** tab retains the set-first overview and internal set viewer.
- Image gallery filters: model, set, source, addition type and free-text search. Favorites filtering also applies to the flat image view.
- The previous low-value **Uitgebreid** set-status filter has been replaced by **Toevoegingen**: all photos, additions to existing baseline sets, or new sets.
- The builder annotates supplemental photo records (sourcePage >= 1000) against the immutable gallery-added-date-baseline.json: existing-set or new-set. Unique added images are counted on their set card and visibly labelled in the flat gallery. Exact duplicate image URLs remain deduplicated; duplicate source IDs remain available for source filtering.
- The flat gallery fetches catalogue chunks with a maximum of five concurrent requests, retains compact image metadata, and lazy-loads only the visible page's thumbnails (60 images). It does not download or rehost media.
- Regression coverage added for a GirlsReleased photo that is a genuinely new image in a set already present in the baseline, including dedupe provenance, source IDs and addition counts.
- Production release commit: 32ed2277b780c765da91576f76622f0ace8222ea; Cloudflare deployment 78482039-69f4-4d56-9b4b-ca6b00a93968; build and deploy stages succeeded. The preceding build attempt exposed an incorrectly escaped path-sanitizer regex; it was corrected before this successful release.
- Production remains on Main, stable hostname only, with Preview deployments disabled. No Actions or paid sandbox was used.
