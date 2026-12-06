# TokyoDoll Gallery — release status

**Verified:** 2026-12-06  
**Canonical repository:** `manuelbirsak-web/MASTER-`  
**Application root:** `08_BUILD/tokyodoll-gallery/`  
**Canonical integration / Cloudflare production branch:** `Main` (case-sensitive)  
**Application code commit:** `2e157d3742a8e36b9fa81b9cee21feb07e3a1746`  
**Current Main / Cloudflare production deployment commit:** `c5b79ea2e2aa3cc511acd1abd38d152a8137b1db`

## Release decision

**PRODUCTION IS DEPLOYED. RELEASE ACCEPTANCE REMAINS NO-GO pending authenticated-session functional QA, iPhone Safari QA, independent CRITIC and GUARDIAN.** Do not describe the site as not deployed or claim full release acceptance.

Cloudflare Pages screenshot supplied on 2026-12-06 shows:
- Production environment deployment successful.
- Automatic deployments enabled.
- Production source branch `Main`.
- Domain `tokyodoll-gallery.pages.dev`.
- Deployment commit prefix `c5b79ea`.

GitHub confirms the exact commit `c5b79ea2e2aa3cc511acd1abd38d152a8137b1db` is the latest Main commit and is the documentation-only release-register correction after the application code commit. The deployed Main tree therefore includes PR #93 application code and its ViperGirls count correction.

## Verified CI

All three workflows passed on the exact deployed commit `c5b79ea2e2aa3cc511acd1abd38d152a8137b1db`:
- TokyoDoll Gallery Checks: PASS — [run 47647955727](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647955727)
- MASTER Validation: PASS — [run 47647955749](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647955749)
- MASTER Copilot Gate: PASS — [run 47647955726](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647955726)

The same three workflows also passed on application code commit `2e157d3742a8e36b9fa81b9cee21feb07e3a1746`:
- Gallery Checks [47647758038](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647758038)
- MASTER Validation [47647758100](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647758100)
- MASTER Copilot Gate [47647757996](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647757996)

## Cloudflare Access — live anonymous checks

Live unauthenticated requests were made on 2026-12-06 to both:
- Production: `https://tokyodoll-gallery.pages.dev`
- Preview: `https://1a7c4979.tokyodoll-gallery.pages.dev`

Both returned the Cloudflare Access sign-in page (HTTP 200 for the login page), with no gallery content exposed. **Anonymous Access gate: PASS for these two tested hostnames.** This does not prove that every historical or future Pages deployment hostname is protected, nor does it test an authenticated session.

Cloudflare Pages screenshot confirms `Main` is the production deployment source branch. This supersedes the earlier open item asking to establish the configured production branch.

## Integration history

- PR #88 merged into Main; it contains the consolidated favorites/personal source library and compact set-index/performance work.
- PR #93 merged into Main; it corrects the ViperGirls source-directory count from 126 to 124 and adds a regression test that reads `data/vipergirls-sets.json`.
- PR #94, #95 and #96 updated release evidence documentation.
- PR #86 was closed unmerged and superseded.
- PR #92 was closed without merging.

## Branch reconciliation

GitHub identifies case-sensitive `Main` as the repository default branch. Lowercase `main` is a separate, divergent branch. The latest recorded comparison reported Main 25 commits ahead and main 16 commits ahead, with common merge base `8480efcf14d69d1288d0ac875f2d9952c3d64710`.

Do not merge, reset, force-push, or automatically rebase these branches. Their histories contain distinct changes. `Main` is the canonical integration branch and the Cloudflare production deployment branch, as evidenced by the Pages dashboard screenshot.

## Source and provenance status

The additional ViperGirls metadata file contains 124 metadata-only records from two threads (57 + 67) across 18 source pages. This is a separate source-data file; it must not be described as 124 new records imported into the active gallery catalog.

Both ViperGirls source registry entries remain `enabled: false`. Terms, current robots policy, access/embedding policy and item-bound adult provenance are not all evidenced. No new crawl or active-catalog merge is authorized by this release status.

TOKYODOLL.tv remains metadata-only. Its crawler entry remains disabled; the import adapter is fail-closed pending the required permission evidence. No official media is copied, hosted, cached, proxied or embedded.

TeensBay remains excluded. Do not crawl, index, preview or embed material from that source.

## Remaining release-acceptance gates

1. **Authorized-session E2E:** With the user's valid Cloudflare Access session, test full catalog loading, set opening, original-source navigation, review queue, favorites, saved links and pagination. Not yet verified.
2. **iPhone Safari QA:** Verify responsive layout, filters, favorites persistence after browser restart, reopening favorites and saved-source actions on the user's iPhone. Not yet verified.
3. **Access configuration audit:** Verify application policy, identity allowlist and any required Access environment variables/secrets in Preview and Production. The live anonymous gate passed on the two tested hostnames; dashboard policy and secret values were not inspected.
4. **Independent CRITIC:** NOT RUN — no independent review receipt for the exact deployed release candidate is recorded.
5. **GUARDIAN:** NOT RUN — no release authorization receipt for the exact deployed release candidate is recorded.

## Scope exclusions

This release register covers TokyoDoll Gallery only. PRIVATE SEARCH and the separate iOS VPN workstream are not part of this release decision.
