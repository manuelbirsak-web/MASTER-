# TokyoDoll Gallery — release status

**Verified:** 2026-12-06  
**Canonical repository:** `manuelbirsak-web/MASTER-`  
**Application root:** `08_BUILD/tokyodoll-gallery/`  
**Canonical integration branch:** `Main` (case-sensitive; repository default branch)  
**Verified application code commit (PR #93):** `2e157d3742a8e36b9fa81b9cee21feb07e3a1746`

## Release decision

**NO-GO — do not enable or deploy production.** Repository CI is green on the current Main commit. This does not satisfy the external security, authenticated-session, device QA, independent CRITIC or GUARDIAN gates.

## Current candidate — 2026-12-06 (not merged or deployed)

**Branch:** `fix/tokyodoll-set-photo-linking`  
**Production state:** unchanged; no deployment or release claimed.

The actual defect was collection identity: official update links were grouped separately from archived photos, and date-prefixed model names did not match canonical official model names. The new implementation uses a normalized model/set identity across sources, so matching photos open in the existing in-gallery viewer instead of sending the user to the publisher.

### Source coverage

- Official update file: 41 records, 40 unique model/set combinations.
- Existing archive: 35 matching sets; 34 meet their source-declared image count, and Sofya G Set 017 has 96/100.
- Five additional exact ViperGirls posts: 432 public image references:
  - Glasha A Set 002: 100 images.
  - Ziliya C Set 002: 200 images.
  - Mila A Set 002: 121 publicly rendered image links in the complete source post.
  - Aksana K Set 007: 7/100 public previews.
  - Adriana C Set 012: 4/200 public previews.
- Combined coverage: 37 complete sets, one partial set (96/100), and two preview-only sets (7/100 and 4/200). The UI labels partial and preview-only sets rather than presenting them as complete.
- No premium filehost archive links were imported. The imported media references are public Pixhost/IMX image URLs; image files are not copied or rehosted.
- Exact original-image URLs are deduplicated within each normalized model/set. Duplicate provenance is retained on the surviving record. The final duplicate count awaits the automated production-catalog build.

### Implemented changes

- `src/set-identity.js`: strips date prefixes and TokyoDoll title prefixes; normalizes model/set identity and extracts expected image counts.
- `scripts/build-catalog.js`: merges official metadata with matching archive photos; includes the five curated ViperGirls posts; validates Pixhost/IMX URL patterns; labels completeness; deduplicates exact image URLs while preserving duplicate provenance.
- `src/main.jsx`: routes new sets to the existing internal viewer; distinguishes complete, partial, preview-only and missing sets.
- `src/personal-library.js`: migrates existing archive/official favorite keys to the normalized identity so saved favorites are not lost.
- `crawler/source-registry.json`: registers five exact public posts with target post ID, model and set identity.
- `crawler/cli.js` and `crawler/parser.js`: enforce exact post scoping for mixed collection threads and allow isolated staging paths.
- `crawler/robots-policy.js`: treats robots.txt 404/410 as an absent policy file; 401/403 and server errors remain fail-closed.
- `.github/workflows/tokyodoll-crawl.yml`: checks out the selected branch and accepts the exact post ID for scoped staging crawls.
- Regression tests cover identity normalization, favorite migration, direct image parsing, exact post scoping, source approval, robots handling, full-set import, completeness and deduplication.

### Controls deliberately corrected

The previous requirement for independent item-by-item age verification and a separate written permission letter was not a universal source requirement; it was an over-restrictive assistant-created gate. The user explicitly approved public ViperGirls TokyoDoll threads and instructed that TokyoDoll models may be assumed 18+. The registry now records this accurately as `user-assumed`, not as independent verification. This assumption is scoped only to the registered TokyoDoll material.

ViperGirls robots.txt returned HTTP 404. Treating that as an automatic prohibition was also incorrect; the crawler now treats 404/410 as an absent robots file under RFC 9309. Authentication failures, explicit disallow rules, paywalls, CAPTCHA, rate limits and anti-bot controls remain respected. Mixed threads are restricted to the exact registered post ID, preventing unrelated posts from entering the gallery.

### Validation still outstanding

- Automated tests and production build on this exact branch head: NOT RUN in this session.
- Independent CRITIC: NOT RUN.
- GUARDIAN: NOT RUN.
- Cloudflare Preview deployment and authenticated-session E2E: NOT RUN.
- iPhone Safari QA: NOT RUN.
- Production merge/deployment: NOT AUTHORIZED by this candidate status.

**Decision: implementation candidate ready for automated validation; production remains NO-GO until the current-head checks and release gates are evidenced.**

## Current integration state

PR #88 is merged into Main. It contains the consolidated favorites/personal source library and the compact set-index/performance work.

PR #93 is also merged into Main. It corrects the ViperGirls source-directory count from 126 to 124 and adds a regression test that reads `data/vipergirls-sets.json` and verifies the displayed count against the actual number of records.

PR #93 merge commit: `2e157d3742a8e36b9fa81b9cee21feb07e3a1746`.

| Check on exact verified application commit | Result | Evidence |
|---|---|---|
| TokyoDoll Gallery Checks | PASS | [Run 47647758038](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647758038): tests, production bundle build and crawler syntax all succeeded |
| MASTER Validation | PASS | [Run 47647758100](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647758100) |
| MASTER Copilot Gate | PASS | [Run 47647757996](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47647757996) |

PR #86 was closed unmerged and superseded. PR #88 is the merged integration path. PR #92 was closed without merging; no production change was made by that PR. PR #93 was merged successfully.

## Branch reconciliation

The repository metadata identifies case-sensitive `Main` as the default branch. Lowercase `main` is a separate, divergent branch.

The latest comparison after PR #93 reports:
- `Main` is 25 commits ahead of `main`.
- `main` is 16 commits ahead of `Main`.
- They share merge base `8480efcf14d69d1288d0ac875f2d9952c3d64710`.

Do not merge, reset, force-push, or automatically rebase these branches. Their histories contain distinct changes. `Main` is the canonical integration branch. The Cloudflare Pages production-branch setting must be checked directly before deciding whether lowercase `main` is still configured as the Pages production branch. GitHub's default-branch setting alone does not establish Cloudflare's configuration.

The manual Cloudflare workflow checks out `Main` and passes `--branch=Main` to Wrangler. Confirm in Cloudflare Pages whether `Main` is the configured production branch; otherwise this workflow may create a preview deployment rather than a production deployment. Do not dispatch it until the release gates pass.

## Source and provenance status

The legacy generic ViperGirls source entries remain disabled. Five exact ViperGirls post sources are separately registered and enabled with user approval, exact post IDs, model/set identity, public access, reviewed source rules and a recorded user-assumed 18+ scope. The 124 metadata-only records from the two earlier discovery threads remain a separate source-data file and are not counted as imported full photosets.

TOKYODOLL.tv official update records remain metadata-only; their official sample pages are used as set identity references, not as full-media sources. No official media files are copied or rehosted.

TeensBay remains excluded. Do not crawl, index, preview or embed material from that source.

## Open release gates

1. **Cloudflare Access coverage:** Independently verify the Access application and policy cover every active Pages preview hostname and the production/custom hostname.
2. **Access environment variables:** Verify `CF_ACCESS_TEAM_DOMAIN` and the correct application-specific `CF_ACCESS_AUD` separately in Preview and Production. GitHub integration cannot inspect Cloudflare account settings or reveal secret values.
3. **Anonymous denial:** Test every active hostname without an Access session and prove no gallery content is returned.
4. **Authorized-session E2E:** With a valid Access session, test full catalog loading, set opening, original-source navigation, review queue, favorites, saved links and pagination.
5. **Current preview:** Deploy/verify a preview for the exact current Main commit. The previously documented successful preview belongs to an earlier candidate and is not evidence for the current commit.
6. **iPhone Safari QA:** Verify responsive layout, filters, favorites persistence after browser restart, reopening favorites and saved-source actions on the user's iPhone.
7. **Independent CRITIC:** NOT RUN — no independent review receipt for the exact current release candidate is recorded.
8. **GUARDIAN:** NOT RUN — no release authorization receipt for the exact current release candidate is recorded.
9. **Production configuration/deploy:** Confirm Cloudflare's configured production branch and Access configuration. Keep production disabled until every preceding gate is evidence-backed PASS.

## Scope exclusions

This release register covers TokyoDoll Gallery only. PRIVATE SEARCH and the separate iOS VPN workstream are not part of this release decision.
