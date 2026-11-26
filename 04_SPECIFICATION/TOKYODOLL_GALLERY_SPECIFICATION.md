# TokyoDoll Gallery Index — Locked Specification

Version: 1.0.0
Status: LOCKED (scope-limited; source rights remain unverified)
Task: TOKYODOLL-GALLERY-2026-11-24

## Objective
Build a responsive, searchable catalog that indexes TokyoDoll model/set posts from the user-specified public forum thread. The catalog must distinguish small preview URLs from original-image destination URLs and provide direct navigation to the source host's original image page.

## Scope
- Source thread: https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/
- Pagination observed: 39 pages, 585 posts; pages are crawled from page 1 through page 39.
- Initial validation page: 38.
- Store text metadata, source post permalink, thumbnail URL, original image destination URL, host, and extraction status.
- Display thumbnail previews only as previews; clicking opens the original host URL in a new tab.
- Model dropdown and set dropdown are derived from the catalog.
- Set dropdown is dependent on the selected model.
- Search supports model, set, post title and post identifier.
- Deduplicate exact original URLs without deleting source provenance.
- Persist per-page crawl checkpoint and diagnostics.
- Respect source site access controls, robots/terms, host protections and removals. No login bypass, CAPTCHA bypass, paywall bypass, access-token reuse or anti-bot evasion.
- Catalog stores links and metadata only. No bulk image download, image mirroring or republication.

## Requirements
R-001 MANDATORY: Thread page 38 is successfully parsed as an extraction fixture.
R-002 MANDATORY: Parser extracts model/set text and pairs each thumbnail with its linked original URL from the same anchor element.
R-003 MANDATORY: Thumbnail and original URL are independent fields and never substituted for one another.
R-004 MANDATORY: The UI provides model and dependent set dropdown filters.
R-005 MANDATORY: A card opens its original image destination on the original host.
R-006 MANDATORY: The catalog preserves source thread page and post permalink provenance.
R-007 MANDATORY: Exact original URLs are deduplicated; conflicting metadata is retained as an audit warning.
R-008 MANDATORY: Crawler supports pages 1–39 sequentially (bounded concurrency of one), with per-page checkpointing and deterministic resume.
R-009 MANDATORY: Crawler only fetches permitted HTML pages and extracts links; it does not download or mirror images.
R-010 MANDATORY: Fail closed on 401/403/429, CAPTCHA, challenge/interstitial pages, or unexpected source layout; checkpoint and stop.
R-011 MANDATORY: Errors and unavailable media are visibly distinguishable; no broken image placeholders disguised as content.
R-012 MANDATORY: Mobile responsive layout and keyboard-accessible filters.
R-013 MANDATORY: Source/rights notice is visible; the app is an index, not a content host.
R-014 MANDATORY: No private user/forum credentials or session tokens are committed.

## Acceptance criteria
A-001 Parser fixture verifies thumbnail/original pair extraction for the page 38 post sample.
A-002 Fixture identifies “Beghe B” and “Set 030A” in the sample post.
A-003 Data validation confirms original links use the anchor href and thumbnails use image src.
A-004 Filter logic returns correct model/set subsets and an empty state.
A-005 Link target is the canonical source-host original URL, not the thumbnail.
A-006 Crawl state records current page, completed pages, item count and last update; resuming skips completed pages.
A-007 Crawler blocks protected/challenge responses without attempting evasion.
A-008 Unit tests pass.
A-009 Deployment and mobile browser tests remain release-blocking; they cannot be inferred from a commit.

## Explicit exclusions
- Downloading, copying, caching or republishing full-resolution images.
- Scraping beyond the 39-page thread or adding other sources.
- Recovering or guessing removed/private image links.
- Circumventing source-host technical controls.
- Claiming rights to the source images.

## Source evidence
Firecrawl inspection, 2026-11-24, source URL page=38:
- HTTP status 200.
- “Page 38 of 39”, results 556–570 of 585.
- Sample post title: “TokyoDoll Beghe B - Set 030A - x150”.
- Sample anchor href: https://imx.to/u/i/2023/01/21/3pvgv2.jpg
- Sample thumbnail src: https://image.imx.to/u/t/2023/01/21/3pvgv2.jpg

## Release gates
All requirements require requirement-mapped evidence. Validation, independent CRITIC and GUARDIAN are mandatory under MASTER. If runtime registry lacks released specialist/skill/tool descriptors, or independent review/Guardian execution is unavailable, release status is BLOCKED and must be reported as such.


## Review queue extension — 2026-11-26
- Items lacking a reliable model/set classification, with extraction status `needs-review`, or carrying conflicting model/set metadata are excluded from the main set gallery.
- These records remain in the canonical catalog and are exposed in a separate paginated review queue.
- The review queue shows provenance and the reason for review; it does not render thumbnails or direct image destinations.
- No review item is promoted automatically. Approval must be a deliberate, recorded decision in a later workflow.
- Existing catalog chunks and crawl checkpoints are preserved.

## Additional source admission gate
- Additional ViperGirls threads and alternative forums are not crawled merely because they are publicly reachable or describe themselves as adult-only.
- Each candidate source requires source-specific permission to index/link/embed, verified adult-content provenance for the relevant material, and a documented terms/robots review.
- Unverified candidates remain excluded from the live gallery and may be represented only as source metadata in a review queue.
- No authentication, access control, paywall, CAPTCHA, rate-limit or anti-bot restriction may be bypassed.
- Do not download, mirror, rehost, or embed third-party images where the source terms do not authorize that use.
