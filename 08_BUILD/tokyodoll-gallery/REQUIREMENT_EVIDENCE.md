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
| Production environment | Cloudflare Pages production branch is Main; automatic deployments enabled; stable hostname covered by Access | Read-only Cloudflare inspection |
| Preview prohibition | No Preview environment used or changed | Confirmed |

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
- MASTER Validator: PASS for canonical-record preservation, classifications, source metadata, deduplication, official updates, exact source scope, thread coverage, expansion and catalog integrity.
- Independent CRITIC: PASS, 16/16 checks, no findings; SHA-256-bound receipt preserved in `data/critic-review.json`.
- MASTER GUARDIAN: RELEASE; Guardian contract: PASS; artifact release decision: RELEASED.
- The workflow artifact contains the collection report, checkpoints, rebuilt public catalog, CRITIC receipt and MASTER/Guardian receipt.
- These results establish the expansion artifact's release gates. They do not replace fresh PR-head checks or confirm Production deployment.

## Production evidence

- Production branch: `Main`.
- Latest deployed Main commit observed before this candidate: `5115f141f9c21baf45c40e874826e88d4017c5fe`; deployment status successful.
- Stable production URL: `https://tokyodoll-gallery.pages.dev`.
- Anonymous request to the stable hostname returned `login_required`, consistent with Cloudflare Access protection. Owner email-OTP was not exercised.
- A Cloudflare check on the PR head reported a successful automatic branch Preview deployment. Its Preview URLs were not used for acceptance testing; this automatic Preview conflicts with the owner's no-Preview instruction and should not be used further.
- No Cloudflare Access or Pages settings were changed. Secret values were not read.

## Release gate

Production merge is authorized by the owner and will trigger Cloudflare's automatic deployment from `Main`. The current candidate must still pass fresh PR-head Gallery Checks and MASTER/Copilot validation. The PR-head workflow records on the previous head reported `action_required` without jobs; no approval action was available in the signed-in GitHub UI. The PR has not been merged, and this candidate has not yet been deployed to Production. No Preview URL is to be used.
