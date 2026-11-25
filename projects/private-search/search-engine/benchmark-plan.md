# Reproducible Benchmark Plan — PRIVATE SEARCH

Version: 0.1.0  
Status: TEST DESIGN / NOT EXECUTED

## 1. Purpose

Compare candidate components and end-to-end search quality using the same fixed corpus and query set. Avoid selecting infrastructure based on marketing claims or isolated demos.

## 2. Candidate systems

### Metasearch
- SearXNG (primary prototype)
- Direct provider adapters where permitted and technically supported

### Crawlers
- Apache Nutch 1.x
- A lighter targeted crawler/fetcher as a control candidate

### Index
- OpenSearch
- Apache Solr

### External discovery
- Brave Search API (subject to terms and cost approval)
- Mojeek (integration/terms to verify)
- Marginalia (integration/terms to verify)
- Common Crawl (batch/historical dataset, not realtime)

## 3. Test corpus

Create a versioned, legally reusable corpus of at least:
- 100 general web pages across distinct domains;
- 25 forum/community pages where crawling is explicitly permitted;
- 25 documents with varied formats (HTML, PDF, text, office formats where safe);
- 50 image records with separate preview and original-asset URLs where available;
- 25 video metadata records.

Use only public, permitted test material. Do not use private accounts, paywalled content, authentication bypass, or sites that prohibit the planned acquisition. Include a small synthetic local corpus to test deterministic edge cases.

Each item receives a known source URL, expected canonical URL, content type, metadata, duplicate group, language and relevance labels.

## 4. Query set

At least 100 fixed queries:
- 25 exact-title / exact phrase;
- 20 broad topical;
- 15 domain-restricted;
- 10 date/freshness constrained;
- 10 image/media discovery;
- 10 forum/document discovery;
- 10 multilingual / spelling-variant queries.

For each query, maintain graded relevance judgments (0 irrelevant, 1 marginal, 2 useful, 3 highly relevant) from a fixed reference set. Keep query wording and judgments versioned.

## 5. Metrics

- Recall@10 and Recall@50
- Precision@10
- nDCG@10
- duplicate-result rate
- source/domain coverage
- proportion of results with canonical/original source URL
- media original-asset verification rate
- p50/p95 query latency
- provider success/timeout rate
- crawl throughput and per-host request rate
- parser success and unsupported MIME rate
- CPU, memory, disk and index growth
- index recovery/backup restore result

## 6. Test protocol

1. Freeze corpus and query-set revision.
2. Record component versions, configuration, hardware and resource limits.
3. Run each candidate with equivalent corpus and mappings.
4. Warm up, then execute at least three measured repetitions.
5. Store raw measurements and test logs with secrets and user query data excluded.
6. Calculate metrics from scripts committed alongside the benchmark.
7. Compare quality and operational cost; document trade-offs.
8. Do not tune one candidate on the held-out query set.
9. Repeat after any major mapping, parser or ranking change.

## 7. Initial pass criteria (provisional)

- No critical source-policy, SSRF or secret-leak defect.
- No data loss across index restart and backup/restore test.
- No result presented as original media without verification.
- No provider outage collapses the full federated result set.
- p95 local-index query latency target: under 1.5 seconds on the declared test hardware at the defined corpus size.
- All source/result provenance fields populated for records where source data provides them.
- Search quality thresholds are set after baseline measurement; do not fabricate a target before collecting a baseline.

## 8. Status

No benchmark has been run. No corpus has been crawled. No provider API has been activated. This file is a test protocol, not test evidence.
