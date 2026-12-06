# TokyoDoll Gallery — release status

**Verified:** 2026-12-06  
**Canonical repository:** `manuelbirsak-web/MASTER-`  
**Application root:** `08_BUILD/tokyodoll-gallery/`  
**Canonical integration branch:** `Main` (case-sensitive; repository default branch)  
**Verified application code commit (PR #93):** `2e157d3742a8e36b9fa81b9cee21feb07e3a1746`

## Release decision

**NO-GO — do not enable or deploy production.** Repository CI is green on the current Main commit. This does not satisfy the external security, authenticated-session, device QA, independent CRITIC or GUARDIAN gates.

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

The additional ViperGirls metadata file contains 124 metadata-only records from two threads (57 + 67) across 18 source pages. This is a separate source-data file; it must not be described as 124 new records imported into the active gallery catalog.

Both ViperGirls source registry entries remain `enabled: false`. Terms, current robots policy, access/embedding policy and item-bound adult provenance are not all evidenced. No new crawl or active-catalog merge is authorized by this release status.

TOKYODOLL.tv remains metadata-only. Its crawler entry remains disabled; the import adapter is fail-closed pending the required permission evidence. No official media is copied, hosted, cached, proxied or embedded.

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


## Maintenance-branch catalog cleanup — 2026-12-06

This work is isolated to `maintenance/tokyodoll-review-dedupe-20261206`. Production and the canonical `Main` branch were not changed.

The source metadata reconciliation now covers 585 original forum posts across 39 pages. The opening post's text metadata was also captured because its post heading was generic while its body identified the model and set.

| Reconciliation result | Count |
|---|---:|
| Original catalog records | 81,826 |
| Records retained in canonical catalog | 81,826 |
| Model/set classified from source metadata | 80,475 |
| Model-only collection classified separately | 210 |
| Non-TokyoDoll source records excluded from active gallery | 1,141 |
| Unresolved records | 0 |
| Metadata conflicts | 0 |
| Exact duplicates detected | 0 |
| Ambiguous URL collisions | 0 |

All 81,826 source records remain in the canonical catalog for traceability. The 1,141 unrelated source records are classified as non-target and excluded from the active TokyoDoll gallery; they were not deleted. The 210-image Adriana C source post has no set identifier in its source title, so it is represented as a model-only collection rather than assigned an invented set number.

The active gallery build contains 80,685 records: 80,475 model/set records and 210 model-only collection records. The review queue has zero unresolved records.

**TokyoDoll review/dedupe workflow:** PASS — run [47653746113](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47653746113). This run completed the cleanup script, repository tests and production bundle build on the maintenance branch. It did not deploy production.

CRITIC and GUARDIAN remain NOT RUN for a production release candidate. This cleanup does not authorize publication. The release gates above remain mandatory.
