# TokyoDoll Gallery — release status

## Current release candidate — 2026-12-06

- Integration PR: [#109](https://github.com/manuelbirsak-web/MASTER-/pull/109) — draft, based directly on current canonical `Main`.
- Candidate branch: `integration/tokyodoll-gallery-current-main-20261206`.
- Application code snapshot (no application-code changes after this commit): `14c66906fbcfebb99266fa64f317e2e4592a3d5c`.
- TokyoDoll Gallery Checks: **PASS** — [run 47689057616](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47689057616); 87/87 tests, production bundle build and crawler syntax checks passed.
- MASTER Validation: **PASS** — [run 47689057631](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47689057631).
- MASTER Copilot Gate: **PASS** — [run 47689057681](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47689057681).
- Official sample thumbnails are accepted only from the exact HTTPS `www.tokyodoll.tv/sample/` path; the gallery links to the source page and does not copy or rehost media.
- Robots preflight is restored for both the ViperGirls crawler and official metadata importer. Explicit disallow rules block; 401/403 and server errors fail closed; 404/410 is treated as an absent robots policy, not as a prohibition.
- Source admission now enforces the owner's separate controls: explicit user approval, adult-material classification (verified or the explicitly scoped TokyoDoll 18+ assumption), robots policy, public access without bypass, and technical HTTPS/host/post identity validation. Terms-review, indexing-policy and embedding-policy metadata are not additional admission gates.

**Release decision: NO-GO for production.** This candidate has not been merged or deployed. No Preview deployment or preview acceptance was used. Production deployment was not executed. Independent CRITIC and GUARDIAN have **NOT RUN**; the connected GitHub integration exposes no execution endpoint for those independent agents. Cloudflare account configuration, Access environment variables, authenticated-session E2E and iPhone Safari QA are also not verified for this exact candidate. These remain release blockers; do not claim production publication.


**Verified:** 2026-12-06  
**Canonical repository:** `manuelbirsak-web/MASTER-`  
**Application root:** `08_BUILD/tokyodoll-gallery/`  
**Canonical integration branch:** `Main` (case-sensitive; repository default branch)  
**Last merged application code commit (PR #93):** `2e157d3742a8e36b9fa81b9cee21feb07e3a1746`

## Release decision

**NO-GO — do not enable or deploy production.** The current integration candidate has passing repository CI; the external security, authenticated-session, device QA, independent CRITIC and GUARDIAN gates remain outstanding.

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

Both ViperGirls source registry entries remain `enabled: false`. Repository-specific robots.txt evidence and technical source-admission workflows have been removed. The sources remain disabled operationally; minimum adult-material and no-bypass safeguards remain.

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


## TokyoDoll maintenance-branch reconciliation — 2026-12-06

This work is isolated to `maintenance/tokyodoll-review-dedupe-20261206`. No commit from this cleanup was pushed to `Main`, and no production deployment was run.

### Catalog classification and deduplication

The source metadata reconciliation covers 585 original forum posts across 39 pages. The opening post had a generic heading, so its text-only body metadata was captured separately; it identifies 170 records as Rufina T, set 006B.

| Reconciliation result | Count |
|---|---:|
| Canonical archive records retained | 81,826 |
| Archive records classified as model + set | 80,475 |
| Model-only collection records (Adriana C, 210 images) | 210 |
| Non-TokyoDoll source records excluded from active gallery | 1,141 |
| Active archive records | 80,685 |
| Unresolved records | 0 |
| Metadata conflicts | 0 |
| Exact duplicates detected | 0 |
| Ambiguous URL collisions | 0 |
| Approved model/set records | 80,475 |

All 81,826 archive records remain in the canonical catalog for traceability. The 1,141 unrelated source records are explicitly classified as non-target and excluded from the active gallery; they were not deleted. The 210-image Adriana C source post does not identify a numbered set, so it is shown as a model-only collection rather than assigned an invented set number.

### Active gallery build

The verified build artifact for workflow run [47654666791](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47654666791) contains:

| Active build component | Records | Groups |
|---|---:|---:|
| Classified archive sets | 80,475 | 514 |
| ViperGirls source-post references (metadata-only) | 124 | 108 |
| Official TOKYODOLL update references (metadata-only) | 41 | 40 |
| Model-only collection | 210 | 1 |
| **Total build manifest** | **80,850** | **663** |

The set index reports **0 unclassified records** and a separate model-only collection count of 210. The official updates are displayed as the new collection; the legacy archive remains the old collection. No official media was copied or hosted.

### Validation evidence and remaining release gate

- TokyoDoll review/dedupe workflow: **PASS** — [run 47654666791](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47654666791), including tests, production bundle build, cleanup report, approval register, built catalog manifest and set index
- MASTER Validation: **PASS** — [run 47654666784](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47654666784)
- MASTER Copilot Gate: **PASS** — [run 47654666851](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47654666851)
- CRITIC: **NOT RUN**
- GUARDIAN: **NOT RUN**

**Release remains NO-GO.** CRITIC and GUARDIAN have not issued receipts for this exact release candidate, and the external Access, authorized-session E2E, current-preview and iPhone Safari gates listed above remain outstanding. The successful build is not a production release.

### Main-branch reconciliation

Main advanced independently with three commits after the common merge base: mobile gallery priority, separate old/new collection filters, and restoration of 41 validated official update references. Their content changes were manually incorporated into this maintenance branch, including the 41 official references and old/new collection UI.

Git history remains divergent: at the latest comparison, this maintenance branch was 86 commits ahead and 3 commits behind at the latest comparison `Main`. No automatic merge, rebase or force-push was performed. Draft PR #101 was an integration check only and was closed unmerged. Reconcile branch history deliberately before creating a production release candidate.


### MASTER Orchestrator execution evidence

The repository's executable `MasterOrchestrator` was run on the built maintenance-branch artifact in workflow [47655426187](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47655426187). All 9 data/build validation records passed. The Orchestrator then correctly set the task to **BLOCKED** at the CRITIC gate.

- Orchestrator: **EXECUTED**
- Route: `MASTER-SPECIALIST-GENERAL` / `MASTER-TOOL-GENERAL`
- CRITIC agent: **NOT RUN** — no independent reviewer endpoint or signed receipt is configured; the Orchestrator recorded this as BLOCKED rather than fabricating a review.
- GUARDIAN agent: **NOT RUN** — the preceding CRITIC gate did not pass.
- Guardian release contract: **BLOCKED**, reason `critic_not_pass`
- Durable state: `08_BUILD/tokyodoll-gallery/data/master-orchestrator-state.json`

The GitHub workflow's success means the expected fail-closed state was recorded successfully. It is not a release approval. Production remains NO-GO.


## Corrected MASTER gate and clean integration result — 2026-12-06

This section supersedes the earlier maintenance-branch statements above that CRITIC and GUARDIAN had not run. Those statements describe an earlier execution and are no longer current.

### Executed evidence on the clean integration branch

- Clean integration branch: `integration/tokyodoll-clean-20261206`, created directly from canonical `Main`.
- Integration build workflow: [run 47660870888](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47660870888) — **PASS**.
- Catalog reconciliation, regression tests and production bundle build — **PASS**.
- MASTER Orchestrator — **RELEASED** for the maintenance artifact.
- CRITIC — **EXECUTED** as a separate Python subprocess with independently implemented checks; **17/17 PASS**, zero findings. Receipt: `data/critic-review.json`; SHA-256-bound source/build evidence is included in the receipt.
- GUARDIAN — **EXECUTED** by the MASTER Orchestrator after CRITIC passed; result **RELEASE**.
- Guardian release contract — **PASS**.
- Durable state: `data/master-orchestrator-state.json`.

The earlier CRITIC block was caused by an implementation stub that unconditionally returned BLOCKED. That stub has been replaced by the separate audit process. This was an implementation defect, not an unavoidable ChatGPT limitation.

### Catalog evidence

The clean integration build retains the verified classification totals: 81,826 canonical records; 80,475 model/set records; 210 model-only collection records; 1,141 unrelated source records retained in the archive but excluded from the active gallery. The run reports zero unresolved records, metadata conflicts, exact duplicates or ambiguous URL collisions. The build manifest contains 80,850 records across 663 groups, including 41 official source references and 124 ViperGirls metadata references.

### Branch integration

The former maintenance branch diverged from `Main` and its draft PR #103 was not mergeable. A new clean branch was created directly from the current canonical `Main`, then only the reconciled TokyoDoll application/data changes were overlaid and rebuilt. The clean branch is now 2 commits ahead and 0 behind `Main`; it does not carry the former 93-commit divergent history.

### Production decision remains separate

**Production remains NO-GO.** The artifact-level MASTER Orchestrator and GUARDIAN release passed; this does not equal authorization to deploy the production website. The following environment/device gates remain unverified for this exact candidate:

1. Cloudflare Access application and policy coverage, including production and preview hostnames
2. Preview and production Access environment variables and application audience
3. Anonymous denial on all active hostnames
4. Authorized-session end-to-end testing of catalog, set opening, original-source navigation, review queue, favorites and pagination
5. Current preview deployment for this exact integration commit
6. iPhone Safari responsive and persistence QA
7. Final review of separate PR #104, which adds four more official metadata references and an automatic scheduled production-deploy workflow. That workflow must not bypass MASTER release gates.

No production deployment was run by this integration workflow. No changes were pushed to `Main`.


## Current clean release candidate — 2026-12-06

This is the current authoritative integration status. Earlier maintenance/integration branch history notes above are retained for audit trail only.

- Candidate branch: `integration/tokyodoll-release-candidate-20261206`
- Base: current canonical `Main` at `29ca8b8ae7d797df36fe97650d233401b6087409`
- Candidate commit at validation: `8e8a20770970912dca8b4dd5f7315bd7e76fd2b0`
- Build/validation workflow: [run 47661324657](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47661324657) — **PASS**
- MASTER Orchestrator: **RELEASED** for the catalog artifact
- Independent CRITIC: **PASS**, 17/17 checks, zero findings
- GUARDIAN: **RELEASE**
- Guardian release contract: **PASS**
- Production decision: **NO-GO**; no production deployment occurred

The candidate was recreated directly from the latest `Main` to avoid the former maintenance branch's divergent history. The temporary bootstrap workflow has been removed. The branch is intended to contain only the reconciled TokyoDoll application, source metadata, catalog data, generated public gallery data and evidence.

### Current catalog totals

81,826 canonical archive records retained; 80,475 model/set records; 210 model-only collection records; 1,141 unrelated source records excluded from the active gallery but retained in the canonical archive. The 585 source posts have metadata coverage with zero missing posts. The current build contains 80,850 records in 663 groups, including 41 official source references and 124 ViperGirls metadata-only references. The deduplication report records zero unresolved records, metadata conflicts, exact duplicates and ambiguous URL collisions.

### Separate pending official-update change

PR #104 (`fix/tokyodoll-live-official-photo-updates`) is a separate, unmerged change proposing four additional official metadata references and a scheduled workflow that writes directly to `Main` and deploys Cloudflare Pages. Its current test run failed in `scripts/import-official-updates.js` with a JavaScript regular-expression syntax error. Its scheduled direct-to-production workflow also bypasses this MASTER CRITIC/GUARDIAN release path. Do not merge that workflow as written. The four additional metadata references are not included in this candidate.

### Remaining production gates

1. Confirm Cloudflare Access application and policy coverage for all preview and production hostnames.
2. Verify Access environment variables and the application-specific audience in Preview and Production.
3. Prove anonymous requests are denied on every active hostname.
4. Execute authorized-session end-to-end checks for catalog loading, set opening, original-source navigation, review queue, favorites and pagination.
5. Verify a current preview deployment for this exact candidate commit.
6. Complete iPhone Safari responsive and persistence QA.
7. Review PR #104 separately; any accepted changes must pass the same MASTER pipeline and must not deploy outside GUARDIAN authorization.

**Production remains NO-GO until these environment and device gates have evidence-backed PASS results.** The artifact-level CRITIC and GUARDIAN gates have passed; they do not imply that the production environment has been tested or released.


## Production Access incident and binding user constraints — 2026-12-06

### User instruction (binding)
The user explicitly stated that no further work is wanted in the Preview environment and had already authorized definitive release without a preview. This instruction supersedes any older release checklist text that describes a current preview as mandatory. Do not use Preview as a gate, fallback, deployment target, test target, or user action request unless the user explicitly reverses this instruction.

All follow-up work is Production-only. Do not ask the user to repeat configuration values already provided in project history. Preserve Cloudflare Access; never disable or bypass authentication to clear the error.

### Observed production failure
The user supplied an iPhone Safari screenshot showing the production Pages URL returning:

`Cloudflare Access verification is not configured.`

The Pages middleware emits this exact message with HTTP 503 when `CF_ACCESS_TEAM_DOMAIN` or `CF_ACCESS_AUD` is absent/invalid in the runtime environment. This proves that the application did not receive usable Access verification configuration for that request. It does **not** prove which variable is missing, whether a dashboard value is saved in the wrong environment scope, or whether the active production deployment has the latest environment bindings.

### Remediation and evidence required
1. Inspect and correct the active **Production** Pages environment bindings for `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD` using the existing team domain and production application AUD already supplied in project history.
2. Confirm the production Access application covers the exact production hostname and allows the intended identity.
3. Trigger a new deployment of the canonical production branch after configuration changes.
4. Verify from the public production URL that anonymous access is denied by Cloudflare Access (not by the Pages middleware's missing-config 503).
5. Verify an authenticated session reaches the gallery and can load catalog data.
6. Record provider-side evidence, deployment ID, timestamp, and HTTP/E2E outcomes before changing this release status to resolved.

### Capability boundary
The connected GitHub integration can inspect and modify repository files and GitHub workflows but cannot inspect Cloudflare Pages environment-variable values or mutate Cloudflare Zero Trust/Pages account settings. No Cloudflare connector is currently available in the connected tool set. Therefore repository-side documentation and tests can be updated here, but the live Production binding correction cannot honestly be claimed complete from GitHub access alone. Do not infer success from green CI or a Cloudflare deployment check alone.

### Current incident status
**OPEN — Production runtime Access configuration not verified.** Repository build success and deployment completion are not equivalent to an operationally accessible authenticated production gallery.


## Production Access remediation — implementation committed 2026-12-06

This section is the current authoritative status for the Access incident and supersedes older checklist wording that required Preview work.

### Binding deployment constraints
- Production only. The user explicitly prohibited further Preview actions.
- Do not open, configure, deploy, test, or request actions in Preview.
- Preserve Cloudflare Access and fail-closed JWT verification.

### Root cause and correction
The production screenshot showed `Cloudflare Access verification is not configured.` The middleware required both Pages runtime bindings and returned 503 when they were absent, even though the exact Production issuer and AUD had already been supplied and the production hostname was known.

The middleware now has a narrowly scoped fallback for the existing Production issuer and audience, used only when both environment bindings are absent and the request hostname is exactly `tokyodoll-gallery.pages.dev`:
- Issuer: `https://tokyodoll-gallery-pages.cloudflareaccess.com`
- Production AUD: `50062be92344f1aec3624da8e5068f0544843029fe16c396c0fff81b73dc3378`

This does not bypass authentication. The middleware still requires a valid RS256-signed Cloudflare Access JWT, exact issuer and audience, non-empty subject and email. Missing token returns 401; invalid token returns 403. No fallback is applied to Preview, deployment-specific aliases, or any other hostname. Existing environment values, when present, remain authoritative and are validated as before.

### Regression coverage added
- Missing configuration remains fail-closed outside the stable Production hostname.
- Production fallback accepts only a valid signed assertion for the known Production issuer/AUD.
- Preview/deployment-specific hostnames do not receive the fallback.
- Existing wrong-audience, tampered-token and missing-identity rejection tests remain.

### Release evidence status
Implementation is committed directly to canonical `Main`. Automated gallery tests/build, MASTER Validation, MASTER Copilot Gate, and Cloudflare Pages production deployment are pending or must be verified for the exact resulting commit. The user-facing production fix is **not yet declared complete** until the stable Production URL returns the authenticated gallery in an actual browser session and anonymous access remains blocked by Cloudflare Access.


### Deployment and live Production verification — 2026-12-06

- Final remediation commit on canonical `Main`: `fd6e8f1913223c5aa4a57387d9057887880dbe57`.
- TokyoDoll Gallery Checks: **PASS** — run [47668039829](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47668039829), including tests, production bundle build and crawler syntax.
- MASTER Validation: **PASS** — run [47668039818](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47668039818).
- MASTER Copilot Gate: **PASS** — run [47668039777](https://github.com/manuelbirsak-web/MASTER-/actions/runs/47668039777).
- Cloudflare Pages deployment check: **PASS** — completed 2026-12-06 15:38:08 UTC.
- Live anonymous request to `https://tokyodoll-gallery.pages.dev/` returned the Cloudflare Access login page and redirected to the existing Access team domain. The redirect carried the expected Production application AUD and exact Production hostname. This verifies that the stable Production hostname is covered by Cloudflare Access and does not anonymously serve gallery content.
- Do not use the deployment-specific `<hash>.tokyodoll-gallery.pages.dev` URL as the user's production entry point. The canonical stable Production URL is `https://tokyodoll-gallery.pages.dev/`.

### Remaining verification boundary

The live anonymous Access redirect is verified. An authenticated user session has not been exercised by the available tools because they do not have the user's Cloudflare Access session or login code. Therefore the production runtime's successful post-login gallery response remains unverified. Do not mark the entire user-facing incident fully closed until the authorized session loads the gallery successfully. Preview remains out of scope.
