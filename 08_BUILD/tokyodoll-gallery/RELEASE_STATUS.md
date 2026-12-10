# TokyoDoll Gallery — release status

## Current release candidate — 7 December 2026

- Integration PR: [#109](https://github.com/manuelbirsak-web/MASTER-/pull/109), merged into canonical `Main` at 2026-12-07 06:44:41 UTC.
- Candidate branch: `integration/tokyodoll-gallery-current-main-20261206`.
- Production merge commit on `Main`: `d127eb90517ec451852c590e77654187d46e0e09`.
- Validated PR head: `9d309a7ecf95715208d9372555c8429fd39cdeac`; merged as `d127eb90517ec451852c590e77654187d46e0e09`.
- The Copilot-authored implementation and its commit history remain intact. Assistant changes are isolated in later commits; no force-push or rewrite of Copilot history was performed.
- The candidate includes normalized model/set linking, favorite migration, 45 official photo-set references, 124 metadata-only source-post references, and 432 public image references from five exact owner-approved posts.
- The four official references missing from the prior public chunks are included: 04277, 04275, 04272 and 04271.
- Two additional exact owner-approved public collection threads were processed: TokyoDoll Collection pages 1–5 and TokyoDoll Special Collection pages 1–13.
- Collection crawl output: 13,274 source items (7,402 + 5,872) and 13,541 added photo references.
- Independent normalized comparison: 86 baseline one-photo sets, 56 expanded, 2 remain with one photo. The baseline was 613 normalized model/set groups, 80,640 photo references and 95 normalized model identities; the integrated catalog now has 616 groups, 94,181 photo references and 95 models.
- The final release receipt reports 95,701 catalog items, 616 groups, 95 models, 61 chunks and 1,351 explicitly classified non-gallery records (210 collection-only and 1,141 non-target).
- The five exact post-scoped source counts remain: Glasha A 002 (100), Ziliya C 002 (200), Mila A 002 (121), Aksana K 007 (7 preview-only images) and Adriana C 012 (4 preview-only images).
- The 7-image Aksana K and 4-image Adriana C records are explicitly labelled preview-only, not complete sets.
- Media files are not copied or rehosted. Premium-download links are not imported.

## Automated release evidence

- Collection expansion workflow run [47765119044](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47765119044): PASS. Both exact thread crawls completed, catalog build succeeded, 56 existing one-photo sets were expanded, and 13,541 additional photo references were measured.
- Catalog validation: PASS. Canonical record preservation, classification, source metadata, deduplication, official updates, exact thread scope, collection expansion, full-set counts and catalog integrity passed.
- Independent CRITIC: PASS, 16/16 checks, no findings. Its SHA-256-bound receipt is recorded in `data/critic-review.json`.
- Release decision: RELEASE; Guardian contract: PASS. Artifact release decision: RELEASED.
- Regression tests in the expansion run: 91/91 passed. Production bundle build and crawler/Python syntax checks passed.
- Current-head Gallery Checks [47765996300](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47765996300), repository validation [47765996330](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47765996330) and pull request gate [47765996407](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47765996407): all PASS. The same three workflows on the Main merge commit [47766211579](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47766211579), [47766211585](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47766211585) and [47766211596](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47766211596): all PASS.

## Owner-defined project scope

Source admission is based on explicit owner approval and the enabled exact source entries. The following separate admission gates have been removed from this project: robots.txt preflight, per-item maturity classification, terms-review, indexing-policy and embedding-policy review. No such fields remain on active source entries.

The crawler retains exact registered source/post identity and basic HTTPS/host consistency for safe fetching and attribution. It never bypasses authentication, CAPTCHA, paywalls, rate limits or anti-bot controls; those challenges stop ingestion. This is a non-bypass safety boundary, not an optional source-admission gate.

## Production environment — verified state

- Cloudflare Pages project: `tokyodoll-gallery`.
- Configured production branch: `Main`.
- Build command/output: `npm run build` / `dist`.
- Automatic production deployments: enabled.
- Stable production hostname: `https://tokyodoll-gallery.pages.dev`.
- Cloudflare Pages reported **Deployed successfully** for Main merge commit `d127eb90517ec451852c590e77654187d46e0e09` (Cloudflare check run `146452137340`, conclusion `success`).
- Cloudflare Access covers the stable hostname. An unauthenticated verification attempt returned `login_required`; owner email-OTP access was not exercised.
- The Cloudflare Git integration automatically generated a branch Preview deployment while the PR was open. No Preview URL was opened or used for acceptance testing. The Main merge commit subsequently received a separate successful Cloudflare Pages deployment check. The stable Production hostname remains Access-protected.
- Automatic PR Preview generation conflicts with the owner's no-Preview instruction. It was not disabled because no Cloudflare project-settings write capability was available in this session. No Preview URL is to be opened or used; disabling future PR previews remains an external Cloudflare settings task.
- No Cloudflare Access or Pages settings were changed. Secret values were not read or changed.

## Remaining verification

- PR #109 is closed and merged; canonical `Main` points to merge commit `d127eb90517ec451852c590e77654187d46e0e09`.
- PR-head Gallery Checks, repository validation and pull request gate all passed. Main-branch versions of all three workflows also passed.
- Collection expansion, independent CRITIC and Release decision receipts all passed and are preserved as workflow artifacts.
- Cloudflare Pages reported successful deployment for the Main merge commit. An unauthenticated fetch of the stable hostname returned `login_required`, consistent with Cloudflare Access. Owner email-OTP and iPhone Safari end-to-end verification remain unperformed.
- Future automatic Cloudflare PR Preview deployment has not been disabled; no Preview URL was used for acceptance.

## Deployment decision

**Production deployment reported successful.** PR #109 was merged to canonical `Main`; Cloudflare Pages reported a successful deployment for the merge commit. The stable hostname is protected by Cloudflare Access. The remaining post-release verification is an authenticated owner email-OTP session and iPhone Safari end-to-end check. No Preview URL was used. Future automatic PR Preview generation still requires a Cloudflare project-settings change outside the available GitHub connector.
