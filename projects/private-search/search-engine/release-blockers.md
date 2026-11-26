# PRIVATE SEARCH — Release blocker register

Status: RELEASE BLOCKED · NOT A RELEASE CANDIDATE

The owner-approved ViperGirls and Models Heaven source scope is recorded. This does not waive source terms, robots, access, operator-contact or item-level safety checks.
Last reviewed: 2026-11-26

| ID | Gate | Current evidence | Required closure |
|---|---|---|---|
| RB-01 | Approved real crawl source and operator contact | Owner-approved scope for ViperGirls and Models Heaven is recorded separately in `source-registry-template.csv` (2026-11-26). `permission_status` remains `pending`; terms URLs, robots responses, operator contact and exact crawl scope are not yet evidenced. Models Heaven returned HTTP 403 in the public review attempt. No crawl performed. | Verify each source's published terms and live robots policy without bypass, record a monitored operator/opt-out contact, confirm exact seed URLs and permitted data classes, then set source permission only after evidence review. |
| RB-02 | Real crawl-to-index acceptance | Offline mocked pipeline test and synthetic index/API tests pass. | Execute a real approved source fetch through DNS-pinned transport, media probe, provenance ingestion and first-party Web/Images search; retain evidence. |
| RB-03 | Production host egress isolation | Dual-stack host firewall script passed runtime test on disposable Ubuntu CI host; loopback blocked and public HTTPS allowed. | Install on intended host, configure reboot persistence, verify deny rules and wrapper readiness on that host. |
| RB-04 | Production deployment target | Local Compose services and loopback UI work in disposable CI. No production host or endpoint selected. | Select/authorize target host, network boundary, backup strategy and access model. No paid/public deployment without explicit approval. |
| RB-05 | MASTER governance runtime | Source governance docs read; executable ORCHESTRATOR/CRITIC/GUARDIAN runtime is not available in this ChatGPT execution context. | Execute independent CRITIC and GUARDIAN through the actual MASTER runtime and attach immutable evidence. Do not substitute an assistant assertion. |
| RB-06 | Third-party legal and security review | Five images are tag+digest pinned; CycloneDX 1.7 SBOMs and Grype 0.122.0 reports were generated in workflow #456. The scan found 3 Critical matches (2 in SearXNG, 1 in Valkey 9.2.0), plus High/Medium findings. Valkey was advanced to 9.2.1; rescan pending. | Resolve all Critical findings, triage High findings, verify the updated Valkey digest by fresh SBOM/Grype evidence, review signatures/provenance/licenses and obtain legal/owner approval for the exact deployment model and provider/media rights. |
| RB-07 | Retention and takedown operations | Suppression and per-source retention preview/deletion tested against disposable OpenSearch records. A preview-first snapshot cleanup utility is implemented with exact repository/prefix/index scoping, successful-only, expired-only and no-global-state safeguards; preview-only and explicit-delete tests passed in workflows #402 and #410 (97 tests total); browser security regression also passed in #410. | Configure a real snapshot repository and naming convention, pass snapshot cleanup tests, approve retention periods/SLA, schedule jobs on the production host and test backup/snapshot purge and reinstatement. |
| RB-08 | Representative benchmark and backend selection | 1,000-document/10-query synthetic benchmark with P@10, R@10, nDCG@10, p50/p95/p99, QPS and Docker resource snapshot. | Use an approved representative corpus and frozen judgments; measure sustained load, coverage, failure rates, CPU/memory/disk and compare cost/operability before choosing OpenSearch or Solr. |
| RB-09 | External provider coverage | SearXNG live integration works after opt-in; local config intentionally enables only Wikipedia. | Review/approve each provider's terms, data-use, rate limits and privacy behavior before enabling broader provider coverage. |
| RB-10 | Critical container vulnerability gate | Workflow #456 recorded Critical Grype findings but did not fail the job. The workflow now fails when any Critical match remains and uploads reports even on failure. | Run the updated workflow on the current head; require zero Critical findings and retain scan artifact. Do not waive findings without direct evidence and a documented security disposition. |

## Release rule

Any open blocker above prevents production release. Do not downgrade or waive a blocker to fit tool limitations. If a required gate cannot be run in the current environment, keep it `NOT_RUN`/`PENDING` and move execution to the proper host or MASTER runtime.

## Verified current build

- 92 Python unit tests pass in the latest full CI static job.
- Playwright desktop and iPhone viewport acceptance passes.
- Docker integration starts OpenSearch, Solr, Tika and SearXNG; synthetic Web/Images/News/Video/Documents/Forums and provider/date/language/domain filters pass.
- Live synthetic PDF extraction, suppression/retention deletion, and external opt-in pass.
- Dual-stack host egress guard runtime test passes on a disposable CI host; production host application remains pending.
- Latest benchmark artifacts and source run ledger are linked from GitHub Actions; see `run-ledger.json`.
