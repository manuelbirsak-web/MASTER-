# TokyoDoll Gallery — release status

**Verified:** 2026-12-06  
**Canonical repository:** `manuelbirsak-web/MASTER-`  
**Application root:** `08_BUILD/tokyodoll-gallery/`  
**Canonical integration branch:** `Main` (case-sensitive)

## Release decision

**NO-GO — production remains disabled.** A successful Cloudflare preview is not a production release and is not sufficient evidence for the security, authorized-session, mobile, provenance, CRITIC or GUARDIAN gates.

## Evidence-backed progress

| Item | Status | Evidence |
|---|---|---|
| Main gallery test/build | PASS on commit `5dbe5a58728350de1264b50015d81e0044faf18d` | GitHub Actions run [47625350515](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47625350515): tests, Vite build and crawler syntax checks succeeded |
| Gallery CI triggers | Updated | `.github/workflows/tokyodoll-gallery-checks.yml` now includes pull requests to `Main` and pushes to `Main` |
| Production workflow branch case | Corrected in source | `.github/workflows/tokyodoll-cloudflare-deploy.yml` now checks out and deploys branch `Main`, not stale lowercase `main` |
| Favorites-only change | Preview PASS; not released | [PR #84](https://github.com/manuelbirsak-web/MASTER-/pull/84), Cloudflare preview build succeeded for `c2a860c` |
| Unified favorites + personal source library | Validation in progress | [PR #85](https://github.com/manuelbirsak-web/MASTER-/pull/85); duplicate `toggleFavorite` declaration found and removed; a single Safari-local favorites store is now used; preview build succeeded for `7eae137`; gallery CI rerun queued/running on `2390ed5` |
| Historical catalog | Preserved | Last build output recorded 81,826 records, 39 chunks, 92 models, 80 sets; no new ViperGirls/Models Heaven crawl was performed |
| Source directory | Present in Main | ViperGirls existing thread, ViperGirls discovery, Models Heaven TokyoDoll category and official TOKYODOLL updates are listed as outbound source links |

## Open deliverables and gates

1. **PR consolidation:** Complete CI for PR #85; inspect the full diff and resolve branch/base divergence. PR #84 is overlapping and should be closed only after the consolidated PR is accepted or deliberately rejected.
2. **Personal library acceptance:** Verify on iPhone Safari that favorites can be added/removed, remain after browser restart, appear in the single favorites view and reopen the correct set. Verify saved source URLs accept only registered HTTPS hosts and reopen correctly.
3. **Source admission:** ViperGirls (existing and additional threads) and Models Heaven remain user-approved but operationally disabled. Terms, current robots policy, access mode, embedding policy and item-bound adult provenance are not all evidenced. Do not crawl or merge until each source-specific gate passes. TeensBay remains excluded. Official TOKYODOLL integration remains metadata-only; no media is copied, hosted, cached or proxied.
4. **Access security:** Verify Cloudflare Access coverage for every preview alias and production hostname. Verify Preview and Production environment variables `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD` independently. Anonymous requests must be denied/redirected before gallery content is returned.
5. **Authorized-session E2E:** Not run. Verify full catalog load, set opening, original-source navigation, review queue and pagination with a valid authorized session.
6. **iPhone/mobile QA:** Not run on the current release candidate. Verify responsive layout, filters, favorites and saved-source interactions in Safari on iPhone.
7. **Independent release controls:** MASTER validation, independent CRITIC and GUARDIAN receipts for the exact release commit are not present in the evidence reviewed for this run. They remain NOT RUN / NOT VERIFIED.
8. **Production configuration/deploy:** The Pages production branch must remain disabled until all prior gates are PASS. The production deployment workflow is manual and must not be dispatched before release authorization.

## Known technical corrections

- The gallery checks workflow previously targeted only the legacy feature branch for push and did not validate the current `Main` integration path. This was corrected.
- The production deploy workflow previously checked out lowercase `main`, while the repository's current default integration branch is uppercase `Main`. The workflow source now targets `Main`.
- A separate integration branch contained two declarations of `toggleFavorite`, causing a real Vite compile failure after all 41 tests passed. The duplicate favorites state and duplicate card control were removed in PR #85. The fixed commit still requires a fresh successful CI run.

## Scope exclusions

This status file covers TokyoDoll Gallery only. PRIVATE SEARCH and the separate iOS VPN workstream are not part of this release decision.
