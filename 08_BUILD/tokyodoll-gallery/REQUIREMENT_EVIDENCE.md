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

## Automated evidence

- Previous exact candidate head: TokyoDoll Gallery Checks run 47689211076 — 87/87 tests, production build and crawler syntax checks passed.
- Subsequent changes removed the robots preflight, simplified source admission, removed the unused dependency and added mandatory MASTER CRITIC/GUARDIAN execution to the workflow.
- Current-head checks must be rerun after these changes; the previous green run is not reused as evidence for the new head.
- The current workflow uploads `critic-review.json` and `master-orchestrator-state.json` as release receipts.

## Production evidence

- Production branch: `Main`.
- Latest deployed commit observed: `5115f141f9c21baf45c40e874826e88d4017c5fe`; deployment status successful.
- Stable production URL: `https://tokyodoll-gallery.pages.dev`.
- Anonymous request redirects to Cloudflare Access login; the gallery is not publicly exposed.
- Access allowlist and relevant Pages secret names were inspected read-only. Secret values were not read.
- No Cloudflare settings were changed.
- An authenticated owner session and iPhone Safari end-to-end have not been independently exercised by this automation.

## Release gate

Production merge is authorized by the owner and will trigger Cloudflare's automatic deployment from `Main`. The current candidate remains blocked until current-head CI, independent CRITIC and MASTER GUARDIAN produce passing evidence. No Preview deployment is part of this workflow.
