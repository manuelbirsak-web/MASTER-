# PRIVATE SEARCH — Release blocker register

Status: RELEASE BLOCKED · NOT A RELEASE CANDIDATE
Last reviewed: 2026-11-26

| ID | Gate | Current evidence | Required closure |
|---|---|---|---|
| RB-01 | Approved real crawl source and operator contact | NASA Earth FAQ candidate reviewed; registry status remains `pending`; no crawl performed. | Provide/confirm a monitored crawler operator contact and explicitly approve the exact source scope/acquisition method in the source registry. |
| RB-02 | Real crawl-to-index acceptance | Offline mocked pipeline test and synthetic index/API tests pass. | Execute a real approved source fetch through DNS-pinned transport, media probe, provenance ingestion and first-party Web/Images search; retain evidence. |
| RB-03 | Production host egress isolation | Dual-stack host firewall script passed runtime test on disposable Ubuntu CI host; loopback blocked and public HTTPS allowed. | Install on intended host, configure reboot persistence, verify deny rules and wrapper readiness on that host. |
| RB-04 | Production deployment target | Local Compose services and loopback UI work in disposable CI. No production host or endpoint selected. | Select/authorize target host, network boundary, backup strategy and access model. No paid/public deployment without explicit approval. |
| RB-05 | MASTER governance runtime | Source governance docs read; executable ORCHESTRATOR/CRITIC/GUARDIAN runtime is not available in this ChatGPT execution context. | Execute independent CRITIC and GUARDIAN through the actual MASTER runtime and attach immutable evidence. Do not substitute an assistant assertion. |
| RB-06 | Third-party legal review | All five runtime images are tag+digest pinned and successfully pulled in workflow #440; CycloneDX 1.7 SBOMs for all five images are generated and checksummed (workflow #447); independent SBOM/license review, signature verification, vulnerability scanning and legal/provider review remain pending. | Legal/owner review for exact deployment/distribution model, enabled engines and media rights; generate/verify SBOM, signatures and vulnerability scan for the digest-pinned images. |
| RB-07 | Retention and takedown operations | Suppression and per-source retention preview/deletion tested against disposable OpenSearch records. A preview-first snapshot cleanup utility is implemented with exact repository/prefix/index scoping, successful-only, expired-only and no-global-state safeguards; preview-only and explicit-delete tests passed in workflows #402 and #410 (97 tests total); browser security regression also passed in #410. | Configure a real snapshot repository and naming convention, pass snapshot cleanup tests, approve retention periods/SLA, schedule jobs on the production host and test backup/snapshot purge and reinstatement. |
| RB-08 | Representative benchmark and backend selection | 1,000-document/10-query synthetic benchmark with P@10, R@10, nDCG@10, p50/p95/p99, QPS and Docker resource snapshot. | Use an approved representative corpus and frozen judgments; measure sustained load, coverage, failure rates, CPU/memory/disk and compare cost/operability before choosing OpenSearch or Solr. |
| RB-09 | External provider coverage | SearXNG live integration works after opt-in; local config intentionally enables only Wikipedia. | Review/approve each provider's terms, data-use, rate limits and privacy behavior before enabling broader provider coverage. |

## Release rule

Any open blocker above prevents production release. Do not downgrade or waive a blocker to fit tool limitations. If a required gate cannot be run in the current environment, keep it `NOT_RUN`/`PENDING` and move execution to the proper host or MASTER runtime.

## Verified current build

- 92 Python unit tests pass in the latest full CI static job.
- Playwright desktop and iPhone viewport acceptance passes.
- Docker integration starts OpenSearch, Solr, Tika and SearXNG; synthetic Web/Images/News/Video/Documents/Forums and provider/date/language/domain filters pass.
- Live synthetic PDF extraction, suppression/retention deletion, and external opt-in pass.
- Dual-stack host egress guard runtime test passes on a disposable CI host; production host application remains pending.
- Latest benchmark artifacts and source run ledger are linked from GitHub Actions; see `run-ledger.json`.
