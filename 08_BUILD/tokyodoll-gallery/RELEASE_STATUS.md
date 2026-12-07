# TokyoDoll Gallery — release status

## Current release candidate — 7 December 2026

- Integration PR: [#109](https://github.com/manuelbirsak-web/MASTER-/pull/109), targeting canonical `Main`.
- Candidate branch: `integration/tokyodoll-gallery-current-main-20261206`.
- Canonical Main base: `5115f141f9c21baf45c40e874826e88d4017c5fe` (Main has not moved).
- Current PR head at this status update: the latest commit on the integration branch; the repository workflow must validate that exact head before merge.
- The Copilot-authored implementation and its commit history remain intact. Assistant changes are isolated in later commits; no force-push or rewrite of Copilot history was performed.
- The candidate includes normalized model/set linking, favorite migration, 45 official photo-set references, 124 metadata-only source-post references, and 432 public image references from five exact owner-approved posts.
- The four official references missing from the prior public chunks are included: 04277, 04275, 04272 and 04271.
- Two additional exact owner-approved public collection threads were processed: TokyoDoll Collection pages 1–5 and TokyoDoll Special Collection pages 1–13.
- Collection crawl output: 13,274 source items (7,402 + 5,872) and 13,541 added photo references.
- Independent normalized comparison: 86 baseline one-photo sets, 56 expanded, 2 remain with one photo. The baseline was 613 normalized model/set groups, 80,640 photo references and 95 normalized model identities; the integrated catalog now has 616 groups, 94,181 photo references and 95 models.
- The final MASTER release receipt reports 95,701 catalog items, 616 groups, 95 models, 61 chunks and 1,351 explicitly classified non-gallery records (210 collection-only and 1,141 non-target).
- The five exact post-scoped source counts remain: Glasha A 002 (100), Ziliya C 002 (200), Mila A 002 (121), Aksana K 007 (7 preview-only images) and Adriana C 012 (4 preview-only images).
- The 7-image Aksana K and 4-image Adriana C records are explicitly labelled preview-only, not complete sets.
- Media files are not copied or rehosted. Premium-download links are not imported.

## Automated release evidence

- Collection expansion workflow run [47765119044](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47765119044): PASS. Both exact thread crawls completed, catalog build succeeded, 56 existing one-photo sets were expanded, and 13,541 additional photo references were measured.
- MASTER Validator: PASS. Canonical record preservation, classification, source metadata, deduplication, official updates, exact thread scope, collection expansion, full-set counts and catalog integrity passed.
- Independent CRITIC: PASS, 16/16 checks, no findings. Its SHA-256-bound receipt is recorded in `data/critic-review.json`.
- MASTER GUARDIAN: RELEASE; Guardian contract: PASS. Artifact release decision: RELEASED.
- Regression tests in the expansion run: 91/91 passed. Production bundle build and crawler/Python syntax checks passed.
- These receipts were produced by the successful collection expansion run and are preserved as workflow artifact evidence. The latest PR-head checks still need to complete on the current head before merge.

## Owner-defined project scope

Source admission is based on explicit owner approval and the enabled exact source entries. The following separate admission gates have been removed from this project: robots.txt preflight, per-item maturity classification, terms-review, indexing-policy and embedding-policy review. No such fields remain on active source entries.

The crawler retains exact registered source/post identity and basic HTTPS/host consistency for safe fetching and attribution. It never bypasses authentication, CAPTCHA, paywalls, rate limits or anti-bot controls; those challenges stop ingestion. This is a non-bypass safety boundary, not an optional source-admission gate.

## Production environment — verified state

- Cloudflare Pages project: `tokyodoll-gallery`.
- Configured production branch: `Main`.
- Build command/output: `npm run build` / `dist`.
- Automatic production deployments: enabled.
- Stable production hostname: `https://tokyodoll-gallery.pages.dev`.
- Latest known production deployment before this release: Main commit `5115f141f9c21baf45c40e874826e88d4017c5fe`, reported successful.
- Cloudflare Access covers the stable hostname. An unauthenticated verification attempt returned `login_required`; owner email-OTP access was not exercised.
- A Cloudflare Pages check on the PR head reported a successful **branch Preview deployment**, with a commit-specific URL and an integration-branch Preview URL. This was created automatically by the Cloudflare Git integration when the PR was checked. It is not the Production deployment. The Preview URLs were not used for acceptance testing.
- This automatic Preview deployment conflicts with the owner's instruction not to use Preview. No further Preview URL should be opened or used. The current repository evidence does not establish that automatic PR Preview deployments have been disabled.
- No Cloudflare Access or Pages settings were changed. Secret values were not read or changed.

## Remaining release gates

- PR #109 is open and marked ready for review; it is mergeable against the current Main base.
- The PR-head workflow records for the previous head reported `action_required` without jobs. The signed-in browser inspection found no owner approval banner or available workflow approval action. These records are not treated as passing checks.
- The current head must receive fresh Gallery Checks and MASTER/Copilot validation results. The successful push-side expansion run and its MASTER/CRITIC/GUARDIAN receipts are valid evidence for the collection build, but do not replace PR-head checks.
- Stable-hostname authenticated owner email-OTP and iPhone Safari end-to-end verification remain unperformed.
- Production has not yet been deployed from this candidate.

## Deployment decision

The owner explicitly authorized Production release. Merge PR #109 to canonical `Main` is the production path because Cloudflare automatic deployments are enabled for `Main`. Do not use the manual workflow if it would create a Preview deployment. Do not claim release until the current PR-head checks pass, the PR is merged, and the resulting Main Production deployment is confirmed. After deployment, verify owner email-OTP access on the stable Production hostname.
