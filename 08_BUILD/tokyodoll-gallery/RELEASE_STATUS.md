# TokyoDoll Gallery — release status

## Current release candidate — 6 December 2026

- Integration PR: [#109](https://github.com/manuelbirsak-web/MASTER-/pull/109), based on canonical `Main`.
- Candidate branch: `integration/tokyodoll-gallery-current-main-20261206`.
- Base Main commit: `5115f141f9c21baf45c40e874826e88d4017c5fe`.
- The candidate integrates normalized model/set linking, favorite migration, five exact owner-approved public source posts, and the official update refresh.
- The candidate build previously completed with 82,427 records, 617 model/set groups, 97 models, 61 chunks and zero exact duplicate photo records.
- The candidate includes 45 official photo-set references, 124 metadata-only source-post references and 432 public image references from five exact posts. Two additional exact public collection threads (5 and 13 pages) have been approved for expansion; their page-level ingestion remains pending.
- The four official references missing from the prior public chunks are included: 04277, 04275, 04272 and 04271.
- Source expansion counts: Glasha A 002 (100), Ziliya C 002 (200), Mila A 002 (121), Aksana K 007 (7 preview images) and Adriana C 012 (4 preview images).
- Official-set completeness: 37 complete, one partial (96/100), two preview-only (7/100 and 4/200).
- Media files are not copied or rehosted. Premium-download links are not imported.

## Owner-defined project scope

Source admission is based on explicit owner approval and the enabled exact source entries. The following separate admission gates have been removed from this project: robots.txt preflight, per-item maturity classification, terms-review, indexing-policy and embedding-policy review. No such fields remain on active source entries.

The crawler retains exact registered source/post identity and basic HTTPS/host consistency for safe fetching and attribution. It never bypasses authentication, CAPTCHA, paywalls, rate limits or anti-bot controls; those challenges stop ingestion. This is a non-bypass safety boundary, not an optional source-admission gate.

## Production environment — read-only verification

- Cloudflare Pages project: `tokyodoll-gallery`.
- Configured production branch: `Main`.
- Build command/output: `npm run build` / `dist`.
- Automatic production deployments: enabled.
- Stable production hostname: `https://tokyodoll-gallery.pages.dev`.
- Latest deployed Main commit at inspection: `5115f141f9c21baf45c40e874826e88d4017c5fe`, deployment status successful.
- Cloudflare Access covers the stable hostname; an anonymous visit redirects to the Access email-login page.
- The Access application is restricted to the configured email allowlist. No bypass or allow-all policy was observed.
- Pages contains `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD`; an additional misspelled `CF_ACCES_AUD` secret is also present. Secret values were not read or changed.
- One read-only inspection reported purpose-justification and temporary-access approval enabled on the exact-host application; a second inspection did not report those settings. This discrepancy is unresolved. No Access or Pages settings were modified.
- No Preview hostname or environment was opened, configured, deployed or tested.

## Release gates on the exact candidate head

- Earlier candidate CI: PASS, 87/87 tests, production bundle build and crawler syntax checks (run 47689211076). This predates the latest source-policy and MASTER-gate changes.
- Current-head CI after those changes: PENDING.
- MASTER independent CRITIC: workflow step added; not yet executed on the current head.
- MASTER GUARDIAN: workflow step added; not yet executed on the current head.
- Cloudflare production configuration and anonymous Access redirect: verified read-only.
- Authenticated owner session and iPhone Safari end-to-end: not exercised by automation; owner email-OTP verification remains a post-deployment check.
- Production settings: unchanged.
- Preview: not used.

## Deployment decision

The owner explicitly authorized the Production release. Merge to canonical `Main` is the production deployment path because Cloudflare automatic deployments are enabled for `Main`. Do not use the manual workflow if it would create a Preview deployment. Release the candidate only after current-head automated checks, independent CRITIC and GUARDIAN pass. After deployment, verify owner email-OTP access on the stable Production hostname.

Historical entries from earlier release candidates have been removed from this current release register; this file records the current decision and evidence only.
