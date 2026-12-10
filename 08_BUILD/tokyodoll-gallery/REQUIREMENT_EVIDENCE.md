# Requirement Evidence — TokyoDoll Gallery

## Current candidate scope

| Requirement | Evidence | Status |
|---|---|---|
| Preserve canonical archive records | 81,826 records; 80,475 model/set, 210 collection-only, 1,141 non-target | Existing source data retained |
| Resolve source metadata | Four metadata files cover 585 unique source posts | Verified in prior candidate |
| Official update coverage | 45 official photo-set references; four missing public-chunk IDs (04277, 04275, 04272, 04271) now included in candidate source data | Candidate build |
| Additional set expansion | 432 public image references from five exact owner-approved posts | Candidate build |
| Existing source index | 124 metadata-only source-post references | Candidate build |
| Set identity | Date-prefixed and canonical model names normalize to one model/set identity | Implemented and covered by tests |
| Favorites | Existing archive/official favorites migrate to normalized set identity | Implemented and covered by tests |
| Completeness labels | 37 complete official sets, one partial (96/100), two preview-only (7/100 and 4/200) | Candidate build report |
| Deduplication | Exact original-image URLs deduplicated within normalized model/set; duplicate provenance retained | Candidate build reports zero duplicate photo records |
| Catalog build | 82,427 records, 617 groups, 97 models, 61 chunks, 1,351 explicitly classified non-gallery records: 210 collection-only and 1,141 non-target | Candidate build |
| Media handling | Public image URLs are referenced at their source; no image files copied or rehosted | Code and source-data review |
| Source admission | Explicit owner approval and exact enabled source entries; five post-scoped sources plus two exact thread paths | Implemented; collection-thread ingestion pending |
| Removed project gates | robots.txt preflight, per-item maturity classification, terms-review, indexing-policy and embedding-policy gates removed | Implemented on current candidate branch |
| Access-control safety | Authentication, CAPTCHA, paywall, rate-limit and anti-bot challenges stop ingestion; no bypass | Retained and regression-tested |
| Production environment | Cloudflare Pages reported successful deployment for Main merge commit `d127eb90517ec451852c590e77654187d46e0e09`; stable hostname covered by Access | Cloudflare check run 146452137340: success |
| Preview prohibition | No Preview URL used for acceptance; Cloudflare automatically generated PR branch Preview deployments | Automatic PR Preview disablement remains outstanding in Cloudflare project settings |

## Exact expansion inventory

| Owner-approved source | Model / set | Public image references |
|---|---|---:|
| ViperGirls post | Glasha A / 002 | 100 |
| ViperGirls post | Ziliya C / 002 | 200 |
| ViperGirls post | Mila A / 002 | 121 |
| ViperGirls post | Aksana K / 007 | 7 |
| ViperGirls post | Adriana C / 012 | 4 |
| **Total** | **5 exact posts** | **432** |

The 7-image Aksana K and 4-image Adriana C records are explicitly labelled preview-only, not complete sets.

## Exact collection expansion evidence

| Measurement | Verified result |
|---|---:|
| Approved source threads | 2 |
| TokyoDoll Collection pages | 5 |
| TokyoDoll Special Collection pages | 13 |
| Source items ingested | 13,274 |
| Added photo references | 13,541 |
| Baseline normalized groups | 613 |
| Baseline normalized models | 95 |
| Baseline photo references | 80,640 |
| Baseline one-photo sets | 86 |
| Existing one-photo sets expanded | 56 |
| Current normalized groups | 616 |
| Current normalized models | 95 |
| Current photo references | 94,181 |
| Current one-photo sets | 2 |

The expansion report independently compares normalized model/set identities. It excludes empty groups and metadata-only forum links from photo counts. Both source checkpoints account for all requested pages, including explicitly recorded pages with no photo posts.

## Automated release evidence

- Collection expansion workflow run [47765119044](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47765119044): PASS.
- Regression tests in that run: 91/91 passed.
- Production bundle build: PASS.
- Crawler and Python syntax validation: PASS.
- Catalog validation: PASS for canonical-record preservation, classifications, source metadata, deduplication, official updates, exact source scope, thread coverage, expansion and catalog integrity.
- Independent CRITIC: PASS, 16/16 checks, no findings; SHA-256-bound receipt preserved in `data/critic-review.json`.
- Release decision: RELEASE; Guardian contract: PASS; artifact release decision: RELEASED.
- The workflow artifact contains the collection report, checkpoints, rebuilt public catalog, CRITIC receipt and release receipt.
- Current PR-head checks all passed: Gallery Checks run 47765996300, repository validation run 47765996330 and pull request gate run 47765996407. Main-branch runs 47766211579, 47766211585 and 47766211596 also passed.
- Cloudflare Pages reported successful deployment for merge commit `d127eb90517ec451852c590e77654187d46e0e09` in check run 146452137340.

## Production evidence

- Production branch: `Main`.
- Main merge commit: `d127eb90517ec451852c590e77654187d46e0e09`; Cloudflare Pages check run 146452137340 reports `Deployed successfully`.
- Stable production URL: `https://tokyodoll-gallery.pages.dev`.
- Anonymous request to the stable hostname returned `login_required`, consistent with Cloudflare Access protection. Owner email-OTP was not exercised.
- Cloudflare automatically generated a PR branch Preview deployment. No Preview URL was opened or used for acceptance testing. The Main merge commit subsequently received a separate successful Cloudflare Pages deployment check. Automatic PR Preview disablement remains outstanding because no Cloudflare project-settings write capability was available.
- No Cloudflare Access or Pages settings were changed. Secret values were not read.

## Release status

PR #109 is merged into `Main`. PR-head Gallery Checks, repository validation and pull request gate passed; Main-branch versions also passed. Catalog validation, independent CRITIC (16/16) and GUARDIAN (`RELEASE`) passed. Cloudflare Pages reports successful deployment for the Main merge commit. The stable hostname remains protected by Cloudflare Access; owner email-OTP and iPhone Safari verification remain outstanding. No Preview URL was used for acceptance. Automatic PR Preview deployment still needs to be disabled in Cloudflare project settings.
