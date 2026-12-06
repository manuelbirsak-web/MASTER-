# Requirement Evidence — TOKYODOLL-GALLERY-2026-11-24

## Current implementation evidence — 2026-12-06

This section supersedes earlier source-admission and set-linking assumptions below where they conflict. Historical check results remain historical and are not evidence for the current candidate.

| Requirement | Implementation evidence | Current status |
|---|---|---|
| Link official updates to existing photos | `src/set-identity.js`, `scripts/build-catalog.js`, normalized model/set identity | IMPLEMENTED; build/test pending |
| Match date-prefixed model names | Date prefix and TokyoDoll title-prefix normalization | IMPLEMENTED; unit test added |
| Direct in-gallery photo viewing | `src/main.jsx` loads all group page chunks into existing set viewer | IMPLEMENTED; browser test pending |
| Complete/partial/preview classification | Expected photo counts parsed from labels; explicit completeness metadata for curated sources | IMPLEMENTED; source audit: 37 complete, 1 partial, 2 preview-only |
| Seven exact ViperGirls posts | `data/vipergirls-fullsets.json`, 712 public image references with exact source post IDs | IMPLEMENTED; build validation pending |
| Premium-download exclusion | No archive/filehost download URLs imported; only public image URLs are used | PASS by source-file inspection |
| Exact duplicate image removal | Exact original URL deduplication within normalized model/set; duplicate provenance retained | IMPLEMENTED; regression test added; full-catalog duplicate count pending build |
| Preserve existing favorites | `src/personal-library.js` migrates old three-part favorite keys to normalized identity | IMPLEMENTED; regression tests added |
| User age assumption | Source registry records user approval and `user-assumed`; does not claim independent verification | IMPLEMENTED |
| Robots 404 handling | 404/410 means absent robots file; 401/403/5xx remain fail-closed | IMPLEMENTED; regression tests added |
| Mixed-thread isolation | Exact target post ID, model and set are registered; crawler requires matching `--post-id` and URL `?p=` | IMPLEMENTED; parser/CLI tests added |
| Isolated staging crawl | CLI accepts exact per-source staging paths used by manual workflow | IMPLEMENTED; automated workflow test pending |
| Production deployment and authenticated QA | Cloudflare preview, authorized session and iPhone Safari validation | NOT RUN |
| Independent CRITIC and GUARDIAN | No independent receipts available in this session | NOT RUN |

Source coverage arithmetic: 45 official update records collapse to 44 unique model/set identities. The current Main archive has 37 official-set groups with photos. Seven exact ViperGirls posts add 712 public image references. Complete curated posts supersede older archive photos for the same set; Mila A Set 002 uses the 121-image curated post instead of its 119-image legacy copy. Final coverage: 40 complete sets, one partial (Sofya G Set 017, 96/100), two preview-only (Aksana K Set 007, 7/100; Adriana C Set 012, 4/200), and one source-only (Glafira E Set 014B).


| Requirement | Evidence | Status |
|---|---|---|
| Thread page 38 parser fixture | `crawler/parser.test.js`; synthetic fixture shaped from previously inspected page-38 sample | PASS on fixture; live source not re-fetched |
| thumbnail/original pairing | same anchor href and child img src | PASS on synthetic fixture |
| model/set extraction | Beghe B / 030A assertions | PASS on synthetic fixture |
| source post identifier | parser extracts post ID from post element or permalink; test asserts 124001194 | PASS on synthetic fixture |
| model and dependent set dropdowns | `src/main.jsx` | IMPLEMENTED; browser test pending |
| direct original link navigation | `src/main.jsx` opens `originalUrl` | IMPLEMENTED; browser test pending |
| crawl pages 1–39; resume | `crawler/cli.js`, sequential requests (concurrency 1), per-page checkpoint | IMPLEMENTED; live crawl not run |
| deduplication/provenance | `crawler/cli.js`; duplicate source pages retained | IMPLEMENTED; end-to-end pending |
| conflicting metadata audit | `metadataConflict` and `metadataConflicts` recorded on conflicting duplicate | IMPLEMENTED; end-to-end pending |
| access-control fail-closed | `parser.js` and `cli.js`; 401/403/429 and challenge detection tests | PASS on synthetic cases |
| responsive UI and empty state | `src/styles.css` and `src/main.jsx` | IMPLEMENTED; browser/mobile test pending |
| metadata-only / no image mirroring | crawler fetches HTML pages and extracts URLs; no image-byte download path | CODE REVIEW PASS |
| no credentials committed | review of all PR-changed files for credential/session material | PASS for changed files reviewed |

## Executed checks

GitHub Actions gallery run:
- Run: https://github.com/manuelbirsak-web/MASTER-/actions/runs/45563476701
- Tested commit: `aff464a2f08fed8c17f0387721880d276d374095`
- Dependency installation: PASS
- Full Node test suite: PASS
- Vite production build: PASS
- Crawler syntax checks: PASS

Additional repository gates:
- MASTER Validation on current branch head `aff464a2f08fed8c17f0387721880d276d374095`: PASS
- MASTER Copilot Gate on current branch head: PASS

## Not executed / release blockers

- Live crawl of source pages 1–39: NOT EXECUTED. The source host could not be revalidated with the available browser fetch, and robots/terms permission has not been verified. Do not start a live crawl until that preflight is confirmed.
- Browser/mobile interaction tests: NOT EXECUTED.
- Deployment/access-control test: NOT EXECUTED.
- Independent CRITIC: NOT EXECUTED; no independent reviewer/agent execution is available in this session.
- GUARDIAN: NOT EXECUTED; no Guardian runtime execution is available in this session.

Overall status: **BLOCKED — no merge, release, deployment, or successful live-crawl claim.**

## Multi-source staging implementation — 2026-11-26

| Requirement | Evidence | Status |
|---|---|---|
| Additional-source output isolation | `crawler/cli.js`; additional sources require source approval, source ID and isolated staging output paths | IMPLEMENTED |
| Cross-source exact URL deduplication | `crawler/catalog-merge.js`; normalized original URL key | IMPLEMENTED; regression-tested |
| Per-material adult provenance | `validateMaterialEvidence`; HTTPS evidence URL, explicit 18+ status, evidence type, review date, reviewer and rationale | IMPLEMENTED; fail-closed tests |
| Metadata conflict handling | Merge retains existing model/set and appends conflict provenance/report | IMPLEMENTED; regression-tested |
| Production catalog protection | Merge output must remain below staging root; crawler additional-source paths cannot target production | IMPLEMENTED |
| Manual-only crawl execution | `.github/workflows/tokyodoll-crawl.yml` now requires manual dispatch and explicit opt-in; source registry approval remains mandatory | IMPLEMENTED |
| Gallery unit tests and Vite build | [Gallery Checks #69](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45824031763), commit `0614459f85195a6980676e37b9e58b64768f95f7` | PASS |
| MASTER Validation | [Run #407](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45824120711), current branch head `68441a9d6166d6d8beadec97bad686dd035f453e` | PASS |
| MASTER Copilot Gate | [Run #308](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45824120715), current branch head `68441a9d6166d6d8beadec97bad686dd035f453e` | PASS |

## Still not executed

- No new source has passed source admission; no additional threads were crawled or added to the catalog.
- The prior push-triggered crawl workflow ran against the legacy thread once. The crawler step returned success, but the persistence step failed and the branch head did not change. The workflow has since been changed to manual-only with explicit opt-in and staging-only output.
- Independent CRITIC review: NOT EXECUTED.
- MASTER-GUARDIAN release review: NOT EXECUTED.
- Authenticated gallery access E2E: NOT EXECUTED. (iPhone 15 Pro validation is tracked only in PRIVATE SEARCH.)
- Cloudflare Access anonymous-denial and authorized-session end-to-end checks: NOT EXECUTED.
- No production merge, deployment or release.

Overall status remains **BLOCKED FOR PRODUCTION RELEASE**. Implementation and automated repository checks have advanced, but source admission, independent review and authenticated mobile/access-control evidence are outstanding.

## Final automated verification — commit `ad3cd13a6227875c56d93de4accb653445e0b67f`

- TokyoDoll Gallery Checks: [PASS](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45826035098) — 37/37 tests, Vite production build and crawler syntax checks.
- MASTER Validation: [PASS](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45826044366).
- MASTER Copilot Gate: [PASS](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45826044417).
- Item-level adult evidence is bound to the exact catalog model name, requires an explicit identity match and specific-subject scope, and is retained in each source provenance record.
- New media and thumbnails require HTTPS; source post/page URLs must match the registered source host.
- Source admission requires dated, attributed HTTPS evidence for terms, robots and embedding. Robots evidence expires after seven days, and every crawl performs a live robots.txt preflight for every requested page. The historical source has no bypass.
- The Pages middleware verifies the signed Cloudflare Access JWT against the configured issuer, signing keys, application audience and token lifetime. Missing configuration or invalid/missing identity fails closed.
- Current production manifest remains 81,826 links, 60,052 direct-image links, 21,774 viewer links, 92 models and 80 sets. No production catalog write occurred.


## Corrected source approval and current-head verification — 2026-11-26

Current PR head inspected: `2df2bd486b689e8fb2252ba35ae90f4d93b4835d`.

The source registry explicitly records:
- ViperGirls legacy thread: `userApproved: true`, `status: approved`, `enabled: false`.
- ViperGirls additional threads: `userApproved: true`, `status: approved`, `enabled: false`.
- Models Heaven TokyoDoll category: `userApproved: true`, `status: approved`, `enabled: false`.
- TeensBay: `status: excluded`, `enabled: false`, host included in `excludedHosts`.

This means the user's source decisions are recorded. It does not mean the operational source-admission gates have passed. Terms/indexing/robots/embedding/access evidence and per-material provenance remain incomplete; therefore no additional crawl or merge is authorized.

Current-head workflow outcomes:
- [TokyoDoll Gallery Checks](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45827303348): FAILURE.
- [MASTER Validation](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45827330271): FAILURE.
- [MASTER Copilot Gate](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45827331640): FAILURE.

Each failed job was retried (attempt 2) and failed again. The GitHub Actions job API reports `runner_id: 0`, empty `runner_name`, and an empty `steps` array; jobs started and failed within approximately 2–3 seconds. The log-download endpoint returned `404 BlobNotFound`. This indicates the jobs did not reach a hosted runner/step execution. The exact GitHub-side cause is not exposed by the available API. It is therefore an infrastructure/runner-start blocker, not evidence of a failing test or build. Current-head code validation remains **UNVERIFIED**.

Release gates still outstanding:
- Independent CRITIC review: NOT EXECUTED.
- MASTER-GUARDIAN review: NOT EXECUTED.
- Authenticated gallery access E2E: NOT EXECUTED.
- Cloudflare Access anonymous-denial and authorized-session tests: NOT EXECUTED.
- Cloudflare Pages Preview and Production variables `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD`: NOT VERIFIED.
- Browser/mobile functional QA: NOT EXECUTED.

No additional source content was crawled. The 81,826-link production manifest and existing checkpoints remain unchanged. No merge, production deployment or release occurred.

**Overall status: BLOCKED / PRODUCTION NO-GO.**


## Preview deployment and anonymous-access verification — 2026-11-26

- Cloudflare Pages deployment for commit `e1bba85965493e568dacdba3341ed035a8287a40` completed successfully. Preview URL: https://22d18c83.tokyodoll-gallery.pages.dev
- Anonymous live fetch of the preview hostname redirected to the Cloudflare Access login page for `tokyodoll-gallery - Cloudflare Pages`; no gallery HTML or catalog content was returned.
- Anonymous live fetch of the canonical hostname `https://tokyodoll-gallery.pages.dev` also redirected to the same Cloudflare Access login page; no gallery HTML or catalog content was returned.
- These are positive anonymous-denial checks for the two tested hostnames only. An authorized user session was not tested; no claim is made that authorized access works.
- The authenticated gallery E2E remains NOT EXECUTED. Access policy configuration and the middleware's configured environment variables still need separate verification.

## GitHub Actions runner-start investigation — 2026-11-26

- Latest commit `e1bba85965493e568dacdba3341ed035a8287a40` triggered Gallery Checks, MASTER Validation and MASTER Copilot Gate.
- All three runs failed within 3–4 seconds. Job API payloads report `runner_id: 0`, empty `runner_name`, and `steps: []`. Retrying failed jobs produced the same result.
- Job log retrieval returned `404 BlobNotFound`; run log retrieval returned an empty body.
- This confirms failure before any workflow step executes. The exact GitHub-side reason is not exposed by the connected GitHub API. The current evidence does not establish whether the cause is Actions billing/spending limits, repository/owner Actions policy, or GitHub-hosted runner service provisioning.
- GitHub's documented troubleshooting flow explicitly recommends checking billing errors and Actions budgets when workflows are blocked before execution: https://docs.github.com/en/actions/how-tos/troubleshoot-workflows
- No runner labels, workflow commands or code were changed speculatively; doing so would not repair an account-level billing or Actions policy block and could create a second failure mode.

**Status:** Preview deployment succeeded and anonymous access was denied on the preview and canonical hostnames. CI execution, authorized-session access, CRITIC and GUARDIAN remain release blockers.


## CI fallback and latest Preview — 2026-11-26

- Added `prebuild: npm test` to `08_BUILD/tokyodoll-gallery/package.json`. npm automatically executes `prebuild` before `npm run build`; this makes the Gallery regression suite part of the Pages build path when Pages uses the configured npm build script.
- Cloudflare Pages deployment for commit `3efb10ceabe9483ad65f705f5064755418ab9525` completed successfully. Preview: https://982c6c49.tokyodoll-gallery.pages.dev.
- Anonymous live fetch of this latest Preview redirected to the Cloudflare Access login page; no gallery content was returned.
- The Cloudflare deployment check reports success. Its detailed build log is not available through the connected tools, so the individual `npm test` output is not independently visible. The prebuild hook is in place, but record the test result as indirect build-path evidence, not as a separately inspected test transcript.
- GitHub Actions workflows on commit `3efb10ceabe9483ad65f705f5064755418ab9525` still fail before steps:
  - Gallery Checks: [run 45832044600](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45832044600)
  - MASTER Validation: [run 45832055495](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45832055495)
  - MASTER Copilot Gate: [run 45832055515](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45832055515)
- GitHub's timing endpoint reports `total_ms: 0` billable runner time for all three jobs and run durations of 3–4 seconds. Job payloads still show `runner_id: 0` and `steps: []`. This confirms no runner executed any workflow steps. It does not distinguish billing/spending restrictions, repository/owner Actions policy, or a GitHub runner provisioning fault.
- The GitHub connector cannot read account billing/spending settings or repository Actions policy settings, and cannot retrieve the check-run annotation payload. These are the remaining external diagnostics required to identify the exact runner-start rejection reason.

**Current release status:** Preview deployment succeeds and anonymous denial is verified on the latest preview hostname. GitHub-hosted CI remains blocked before runner execution; authorized-session E2E, environment-variable verification, independent CRITIC and MASTER-GUARDIAN remain outstanding. Production remains NO-GO.


## Latest deployed Preview and owner smoke test — 2026-11-26

- Preview deployment for current PR head `1d904815491bb95fba9de3c0092ce2ebc7fa773b`: **Cloudflare Deploy successful**. Preview: https://80e77153.tokyodoll-gallery.pages.dev. Deployment ID: `80e77153-7b4a-48b0-8618-8db757e8f5e4`.
- Live unauthenticated fetch of the Preview redirected to the Cloudflare Access sign-in page. Live unauthenticated fetch of the canonical `tokyodoll-gallery.pages.dev` hostname also redirected to Cloudflare Access.
- Owner completed Access authentication and confirmed the gallery works, including catalog, models, sets, search and pagination. Evidence type: owner-confirmed functional smoke test; no independent browser/mobile recording was captured.
- This is a successful Preview deployment and positive functional acceptance signal, not production release approval.

## Current release gate status — 2026-11-26

- MASTER Validation run `45871152723`: failure before runner execution. Job reports `runner_id: 0`, no steps and no downloadable job log.
- MASTER Copilot Gate run `45871152724`: same pre-runner failure signature.
- The connected GitHub API does not expose the repository Actions policy or billing/spending settings endpoints, so the exact runner-start cause cannot be diagnosed or changed through this connection. No speculative workflow changes or gate bypasses were made.
- Independent CRITIC review: NOT EXECUTED.
- MASTER GUARDIAN release review: NOT EXECUTED.
- Independent authenticated mobile E2E: NOT EXECUTED; owner smoke test is recorded separately above.

**Overall status: Preview deployed and owner smoke test passed; production remains NO-GO until current-head MASTER checks, CRITIC and GUARDIAN pass.**


## Follow-up CI diagnosis — 2026-11-28

- Re-inspected the actual workflow definitions: `.github/workflows/main.yml` (MASTER Validation) and `.github/workflows/copilot-master-gate.yml` (MASTER Copilot Gate). Both use `runs-on: ubuntu-latest`; their job steps are ordinary checkout, Python setup, dependency installation and repository validation. No custom runner label or self-hosted runner requirement is present.
- Re-inspected the latest failed attempt check-run metadata for head `1d904815491bb95fba9de3c0092ce2ebc7fa773b`. Both checks have one annotation, but the connected GitHub API rejects the annotations endpoint; job logs and steps remain unavailable. The check runs failed before a runner/step was assigned.
- The PR description currently states that GitHub Actions minutes are exhausted until reset. This is an owner-authored project note and makes the Actions usage/budget limit the leading hypothesis; it is **not independently verified** from billing data.
- GitHub's official troubleshooting guidance says an Actions budget can unblock workflows that fail due to billing or storage errors by permitting further metered usage. Source: https://docs.github.com/en/actions/how-tos/troubleshoot-workflows
- The connected GitHub integration exposes repository/code and workflow rerun operations but no Actions billing-budget or repository Actions-settings write operation. The Actions settings/billing endpoints are not in its permitted API surface. No account-level change can therefore be made from this session.
- No workflow YAML, runner labels, test commands or required gates were weakened or bypassed.

**Next recovery action:** inspect the account's Actions budget/usage and either set a positive budget (if additional metered usage is acceptable) or wait for the included monthly usage reset. Then rerun MASTER Validation and MASTER Copilot Gate and require actual runner steps plus green conclusions. If budget/usage is not the cause, inspect repository/owner Actions policy and GitHub Support diagnostics.

**Release status remains BLOCKED / NO-GO.**


## Website source-directory implementation — 2026-12-05

- Added responsive source-directory UI to the private gallery.
- Added outbound entries for the existing ViperGirls thread, ViperGirls additional-source discovery, the direct Models Heaven TokyoDoll category, and official TOKYODOLL.tv updates.
- The Models Heaven link was checked against the public forum navigation and points into **Adult Content — 18+ Models Only → Softcore → TokyoDoll**. The mixed top-level forum index is not linked.
- The existing official-source metadata remains represented by the manifest's 41 official source links. Existing production data manifest currently reports 81,867 records, 92 models and 80 sets; this task does not rewrite it.
- Added unit checks for source-directory URLs and exclusion of TeensBay.
- Scope boundary: these website additions are source navigation only. No new media was crawled or imported. The user's statement that all intended material is 18+ is recorded as an owner assertion, but it does not create item-bound age/identity evidence required by the existing ingestion gate.
- No Terms/robots/embed/access permission was inferred from private-site status. Existing fail-closed source registry and Cloudflare Access middleware remain unchanged.
- Deployment and authenticated iPhone E2E are pending the result of the post-commit build/deployment checks below.

Release state at this point: source-navigation change implemented in code; actual new media ingestion and production promotion are not claimed.
