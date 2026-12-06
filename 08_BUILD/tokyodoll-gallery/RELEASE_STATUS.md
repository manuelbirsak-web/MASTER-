# TokyoDoll Gallery — release status

**Verified:** 2026-12-06  
**Canonical repository:** `manuelbirsak-web/MASTER-`  
**Application root:** `08_BUILD/tokyodoll-gallery/`  
**Canonical integration branch:** `Main` (case-sensitive)

## Release decision

**NO-GO — production remains disabled.** The current integration candidate has passing repository CI and a successful Cloudflare preview, but the security, authorized-session, iPhone/mobile and independent CRITIC/GUARDIAN gates are not all evidenced.

## Current integration candidate

[PR #86 — consolidated favorites and personal source library](https://github.com/manuelbirsak-web/MASTER-/pull/86)  
Branch: `feature/tokyodoll-personal-library-consolidated`  
Verified candidate commit: `08c4fb51a80dae95718d0c17f678ca5cfc591390`

| Check | Result | Evidence |
|---|---|---|
| TokyoDoll tests | PASS | [Run 47625967003](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47625967003): test step completed successfully |
| Production bundle build | PASS | Same run: Vite build completed successfully |
| Crawler syntax | PASS | Same run: all configured `node --check` checks passed |
| MASTER Validation | PASS | [Run 47625967043](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47625967043), exact candidate commit |
| MASTER Copilot Gate | PASS | [Run 47625967007](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47625967007), exact candidate commit |
| Cloudflare Pages preview | PASS | [Preview](https://c21bf32c.tokyodoll-gallery.pages.dev), latest candidate commit |
| PR mergeability | PASS | GitHub reports mergeable; PR remains open and unmerged |

The candidate consolidates favorites into one Safari-local store, provides an in-site favorites view, and adds a personal saved-source-link list with HTTPS and registered-host validation. It also includes catalog build integrity checks and an official metadata-only import adapter. No source media is copied, hosted, cached or proxied.

## Other repository corrections completed

- Gallery checks now run for pull requests and pushes to canonical `Main`; the previous workflow only covered a legacy feature branch.
- MASTER Validation and MASTER Copilot Gate now include canonical `Main` in their push and pull-request branch filters. Their exact-PR checks now run on PR #86.
- The manual Cloudflare production workflow now checks out and deploys branch `Main`, not lowercase `main`.
- An earlier integration branch had duplicate `toggleFavorite` declarations, which caused a real Vite compile failure despite 41 passing unit tests. The duplicate state and duplicate card control were removed in the consolidated candidate. The fixed candidate now passes the complete Gallery CI pipeline.
- PR #84 (favorites-only) and PR #85 (older unrebased source-library candidate) have been closed as superseded by PR #86. Both were closed unmerged; PR #86 is the single active integration path.

## Open deliverables and release gates

1. **Cloudflare Access coverage:** Not independently verified for every active `*.pages.dev` preview alias and the production hostname. The web inspection channel could not access the Pages URLs. Cloudflare account settings are not directly available through the connected GitHub integration.
2. **Access environment variables:** Verify `CF_ACCESS_TEAM_DOMAIN` and the correct application-specific `CF_ACCESS_AUD` independently in both Preview and Production. Do not assume one environment's value is valid for the other.
3. **Anonymous denial:** Execute an unauthenticated request against each hostname and prove that no gallery content is returned before Access authentication.
4. **Authorized-session E2E:** Not run. With a valid Access session, verify full catalog loading, set opening, original-source navigation, review queue, favorites, saved links and pagination.
5. **iPhone Safari QA:** Not run on the current candidate. Verify responsive layout, filters, favorites persistence after browser restart, reopening a favorite and saved-source actions on the user's iPhone.
6. **Independent CRITIC:** NOT RUN — no independent review receipt for the exact release candidate is recorded.
7. **GUARDIAN:** NOT RUN — no release authorization receipt for the exact release candidate is recorded.
8. **Production configuration/deploy:** Keep the Pages production branch disabled. The manual production deployment workflow must not be dispatched until all gates above are evidence-backed PASS.

## Source and provenance status

- Existing ViperGirls thread, ViperGirls discovery and Models Heaven TokyoDoll category are present as outbound source-directory links.
- ViperGirls (existing and additional threads) and Models Heaven are user-approved but remain operationally disabled for crawling. Current source terms, robots policy, access/embedding policy and item-bound adult provenance are not all evidenced. No new crawl or merge was performed.
- TeensBay remains excluded and is not exposed in the gallery navigation.
- Official TOKYODOLL.tv integration remains metadata-only. The import adapter is fail-closed pending written metadata permission; the checked-in official updates data file is empty. No official media is copied or embedded.
- The historical archive remains preserved. The last successful catalog build reported 81,826 records, 39 chunks, 92 models and 80 sets.

## Scope exclusions

This release register covers TokyoDoll Gallery only. PRIVATE SEARCH and the separate iOS VPN workstream are not part of this release decision.
