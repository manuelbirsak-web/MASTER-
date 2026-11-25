# Architecture Decision Record — PRIVATE SEARCH Search Engine

Date: 2026-11-25  
Status: PROPOSED / BENCHMARK REQUIRED

## ADR-001 — Federated search foundation

**Decision:** Use SearXNG as the initial metasearch foundation for the prototype, not as the complete product.

**Rationale:** SearXNG is explicitly a metasearch engine; it aggregates external engines and does not itself provide the first-party crawl/index required by this project. It supports categories and configurable engine adapters.

**Implication:** Keep the SearXNG boundary replaceable behind an internal query-orchestration interface. Preserve provider identity and per-provider errors.

**Evidence:**  
- https://docs.searxng.org/user/about.html  
- https://docs.searxng.org/dev/engines/engine_overview.html  
- https://docs.searxng.org/user/configured_engines.html

## ADR-002 — First-party crawler

**Decision:** Evaluate Apache Nutch 1.x as the first crawler candidate; do not adopt Nutch 2.x.

**Rationale:** Apache's project documentation describes Nutch as extensible, scalable and plugin-based, with parsing and indexing integrations. Apache's wiki identifies 1.x as active and 2.x as inactive.

**Open validation:** Operational complexity, crawl frontier behavior, plugin compatibility, scheduling, politeness/rate controls, Java/Hadoop footprint and fit for targeted source discovery must be benchmarked against alternatives.

**Evidence:**  
- https://nutch.apache.org/  
- https://cwiki.apache.org/confluence/spaces/nutch/overview

## ADR-003 — First-party index

**Decision:** Do not lock OpenSearch or Solr yet. Benchmark both against the same records, mappings, queries, filters and resource limits.

**Rationale:** The project needs text search, structured metadata, filters, deduplication support and potentially vector/semantic retrieval later. A dual-index production architecture is not justified before measurement.

**Open validation:** Ingestion throughput, query latency, operational memory/disk, schema evolution, backup/restore, security model, licensing and upgrade complexity.

**Candidates:**  
- OpenSearch: https://docs.opensearch.org/latest/  
- Apache Solr: https://solr.apache.org/guide/

## ADR-004 — External discovery providers

**Decision:** Treat Brave Search API, Mojeek, Marginalia and Common Crawl as candidate sources only. No API key or production dependency is approved.

**Rationale:** Brave documents independent web, news, image and video search APIs. Common Crawl is a dataset source, not a realtime search engine. Terms, cost, retention/storage rights, redistribution restrictions, rate limits and query privacy must be checked before activation.

**Evidence:**  
- https://api-dashboard.search.brave.com/documentation  
- https://search.marginalia.nu/  
- https://commoncrawl.org/

## ADR-005 — Privacy and crawl safety

**Decision:** Privacy, source-policy enforcement and SSRF protections are architectural controls, not optional post-launch hardening.

**Rationale:** A crawler accepts untrusted URLs and content. It must defend against internal-network access, malicious files, crawl traps, excessive resource consumption and source-policy violations.

**Implementation gate:** Source registry, allow/deny policy, robots/terms review, host rate limits, network egress restrictions, MIME/size limits, parser sandboxing, secret redaction and takedown workflow.

## Decision status

- SearXNG prototype foundation: APPROVED FOR REVERSIBLE PROTOTYPE.
- Nutch 1.x: CANDIDATE; benchmark pending.
- OpenSearch / Solr: UNDECIDED; benchmark pending.
- External API activation: NOT APPROVED.
- Production deployment/crawling: NOT APPROVED.

## ADR-006 — SearXNG local prototype and licensing

**Decision:** Add a loopback-only SearXNG container profile for reversible local smoke testing. Keep the initial configuration restricted to the Wikipedia engine. Do not activate a broad provider set until each source is reviewed and recorded in the source registry.

**Security boundary:** Host port binds to 127.0.0.1. The development profile is not suitable for LAN/public exposure. Secrets are supplied through an ignored local `.env`; no secret is committed.

**License:** SearXNG is licensed under AGPL-3.0. Before distribution, modification or network-service operation, review the applicable license obligations with the intended deployment and distribution model. This is a legal-review item, not a technical blocker to local evaluation.

**Evidence:**
- https://docs.searxng.org/admin/installation-docker
- https://docs.searxng.org/admin/settings/settings.html
- https://github.com/searxng/searxng/blob/master/LICENSE

**Status:** Configuration committed; container not started; browser/API smoke test not executed.

## ADR-007 — Pinned index-engine smoke-test versions

**Decision:** Use OpenSearch 3.10.1 and Apache Solr 10.1.0 for the first comparable local smoke benchmark.

**Rationale:** These are the latest stable releases confirmed on their official project sites on 25 Nov 2026. Pinning versions avoids mutable `latest` tags for the index comparison.

**Safety:** The benchmark Compose stack disables OpenSearch security only for loopback-bound local testing. It must never be exposed to a LAN or public network.

**Evidence:**
- https://opensearch.org/downloads/ (OpenSearch 3.10.1, released 24 Nov 2026)
- https://solr.apache.org/downloads (Solr 10.1.0, released 27 Oct 2026)

**Status:** Compose configuration committed; containers and integration tests not run.

## ADR-008 — First-party federated query orchestrator

**Decision:** Implement a small provider-independent orchestration layer that queries the local SearXNG metasearch endpoint and the selected first-party index independently, labels result provenance, deduplicates canonical URLs and returns partial results when one provider fails.

**Privacy:** The CLI does not persist query history. Endpoints are loopback-only by default. Remote endpoints require an explicit flag and must resolve exclusively to public addresses.

**Scope:** This is an integration prototype, not a public API or complete search UI. Ranking is provider-priority based at this stage; calibrated cross-source ranking is a later benchmark task.

**Status:** Code and unit tests committed; runtime integration not executed.

## ADR-009 — Local document parsing with Apache Tika

**Decision:** Use the official Apache Tika 4.2.0 minimal Docker image as an isolated local parsing service. The crawler sends bounded document bytes to the local `/tika` endpoint; it never asks Tika to fetch a remote URL.

**Rationale:** Tika supports broad document extraction and provides a language-independent REST interface. Version 4.2.0 is the current stable release on the 25 Nov 2026 project download page. The minimal image avoids OCR/GDAL/ffmpeg dependencies until those capabilities are justified.

**Security:** Loopback-only port binding, 1 GiB memory cap, 1 CPU limit, read-only root filesystem and bounded temporary storage. The client restricts endpoint to loopback, input to 20 MiB and extracted output to 2 MiB. Tika parses untrusted files and must not be publicly exposed.

**License:** Apache License 2.0; retain required notices and verify image provenance/digest before production.

**Evidence:**
- https://tika.apache.org/download.html
- https://tika.apache.org/docs/4.2.x/using-tika/docker.html

**Status:** Compose service and client committed; no container or parser integration test has been executed.

## ADR-010 — External provider query forwarding is opt-in

**Decision:** The federated search CLI queries the first-party local index by default. SearXNG/external provider forwarding is disabled unless the caller explicitly passes `--include-external`.

**Rationale:** A self-hosted metasearch service can protect the user's IP from downstream providers, but the search terms still leave the user's infrastructure and are subject to each provider's own processing and retention policies. That disclosure must not be implicit.

**Status:** Default and CLI opt-in implemented; unit tests committed; runtime test not executed.

## ADR-011 — Apache Nutch candidate version

**Decision:** If Nutch enters the comparative crawler test, evaluate Apache Nutch 1.23, not an older 1.x release or Nutch 2.x.

**Verified release facts (25 Nov 2026):**
- Nutch 1.23 was released on 8 September 2026.
- It requires JDK 17 at build and runtime.
- Hadoop 3.5.0 is the minimum only when operating Nutch on a Hadoop cluster.
- The release includes 34 fixes/improvements and addresses three CVEs.

**Implication:** Nutch's persistent crawl frontier and mature plugin model may be valuable at larger scale, but its Java/Hadoop operational footprint is a measurable cost. For explicitly approved, targeted source sets, the custom sequential fetcher remains the low-complexity control candidate.

**Evidence:**
- https://nutch.apache.org/news/nutch-1.23-release/
- https://lists.apache.org/thread/oo5r0zjsfd9hhrmymdp4wbq4chhc275j

**Status:** Candidate documented; Nutch runtime not installed or tested.
