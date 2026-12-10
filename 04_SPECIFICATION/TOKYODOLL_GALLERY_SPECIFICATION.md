# TokyoDoll Gallery Index — Specification

Version: 1.1.0
Status: ACTIVE — existing catalog preserved; additional sources admitted incrementally
Task: TOKYODOLL-GALLERY-2026-11-24

## Objective
Build a responsive, searchable catalog of TokyoDoll model/set posts. Distinguish thumbnail previews from original-image destinations, preserve provenance, and navigate to the original host. The gallery is an external-link/embed index, not an image host.

## Existing source and preserved data
- Source thread: https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/
- Existing crawl: 39 pages, 585 posts.
- Existing catalog/checkpoints are preserved; new sources must use isolated source IDs and output namespaces so they cannot overwrite the original catalog.

## Functional requirements
- Store text metadata, source post permalink, thumbnail URL, original image destination, host and extraction status.
- Load thumbnails from the original host; clicking opens the original image destination.
- Model and dependent set filters; search model, set, title and post ID.
- Deduplicate exact original URLs while retaining all source provenance.
- Detect probable cross-source duplicate sets conservatively; uncertain matches go to review, never automatic merge.
- Persist per-page checkpoints and diagnostics for every source.
- Metadata and URLs only: no image downloading, mirroring, caching, proxying or republication.
- Honor source removals, host directives and access controls.
- Stop on 401/403/429, CAPTCHA, challenge/interstitial pages or unexpected layouts. Never bypass restrictions.

## Source admission policy
Use the exact, owner-approved entries in the source registry. Keep disabled and excluded sources out of the crawl.

1. Check public access and stop at login, paywalls or technical challenges.
2. Respect source and host restrictions on crawling and embedding. Use a source link where the host disallows embedding.
3. Verify adult provenance for the specific material. A forum-wide banner or category name is insufficient. Mixed age contexts or unresolved provenance keep the source disabled.
4. Register the source host and canonical origin and check the enabled status before fetching.

## Acceptance criteria
- Page 38 parser fixture pairs thumbnail src and original anchor href correctly.
- Model/set parsing and dependent filters return correct results.
- Original links navigate to canonical source-host destinations.
- Duplicate URLs retain multiple source post references; uncertain set matches remain separate and reviewable.
- Checkpoints resume deterministically per source without overwriting existing data.
- Protected/challenge responses stop the crawl without evasion.
- Unit tests, production build, authenticated desktop/mobile QA and MASTER release gates pass.

## Explicit exclusions
- Downloading, copying, caching, proxying, mirroring or republishing image bytes.
- Recovering removed/private links.
- Circumventing source controls.
- Treating unknown-age material as verified adult material.
- Automatically merging uncertain duplicate sets.

## Review queue
Unclassified records, metadata conflicts and uncertain cross-source duplicate candidates remain outside the main gallery. The review queue displays metadata and source provenance; it does not automatically promote records.

## Release gates
Requirement-mapped validation, independent CRITIC and MASTER GUARDIAN are mandatory. Deployment and authenticated mobile QA require direct evidence; they cannot be inferred from a successful commit.
