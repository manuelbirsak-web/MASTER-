# PRIVATE SEARCH benchmark and acceptance report — 2026-11-26

## Latest full CI validation

- Workflow: [#374](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45819102319)
- Workflow head: `97cc937e22bc084162b1310edf40b8513caf5125`
- Static job: PASS; 92 Python unit tests; Playwright desktop 1440x1000 and iPhone 13 viewport; shell syntax; dual-stack egress runtime smoke.
- Docker job: PASS; OpenSearch, Solr, Tika and SearXNG readiness; live generated-PDF extraction; local API; external opt-in; category/filter integration; suppression/retention deletion; 1,000-document benchmark.
- Artifact: `private-search-benchmark-smoke`, ID `15117156165`, SHA-256 `6cfffa17d1aa742773b09761bb4db92d75e6485750b50fca32f3e98b18ec3fc6`, expires 2026-12-10.

## 1,000-document / 10-query synthetic benchmark

| Metric | OpenSearch 3.10.1 | Solr 10.1.0 |
|---|---:|---:|
| Indexed documents | 1,000 | 1,000 |
| Passed queries | 10/10 | 10/10 |
| P@10 | 1.0000 | 1.0000 |
| R@10 | 0.0996 | 0.0996 |
| nDCG@10 | 1.0000 | 1.0000 |
| P50 | 14.73 ms | 8.18 ms |
| P95 | 45.26 ms | 30.58 ms |
| P99 | 45.26 ms | 30.58 ms |
| Estimated QPS | 51.27 | 88.35 |

Solr led this synthetic run on latency and estimated throughput. Do not select a production backend from this evidence: corpus and relevance judgments are generated, only 10 queries were used, and no sustained concurrency/real-source coverage test has been run.

## Additional runtime acceptance

- Generated PDF extracted through local Tika: PASS.
- First-party Images search returned a MIME-verified synthetic asset: PASS.
- News, Video, Documents and Forums filters: PASS.
- External forwarding disabled by default; SearXNG called only after explicit opt-in: PASS.
- Synthetic takedown and retention preview/delete with post-delete zero-match verification: PASS.
- Crawler UID blocked from arbitrary loopback, allowed only Tika `127.0.0.1:9998`, and allowed public HTTPS: PASS.
- Explicit IPv6 DNS resolver `/128` allow rule plus IPv4 metadata and IPv6 ULA deny rules: PASS on disposable Ubuntu CI host.

## Release limitations

- No real source has been crawled; NASA Earth FAQ remains a pending candidate, not an approved source.
- The host egress firewall has not been installed on the intended production host or made reboot-persistent there.
- No production deployment target has been selected or authorized.
- Backup/snapshot purge and scheduled retention operations remain open.
- Legal/owner review of licenses, provider data-use terms and media rights remains open.
- MASTER CRITIC and MASTER GUARDIAN have not been executed in their actual governance runtime.
- No release is authorized; status remains `NOT_RELEASED`.

## Final browser-security and snapshot-retention regression — workflow #410

Workflow: [#410](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45821876599) · head `93d8b4577f81f3d1a73dce0722b37e86306a1d30`.

- Static/unit job: PASS, 97 tests; Playwright desktop and iPhone 13 acceptance both passed with malicious HTML/script, `javascript:` URL, credential-bearing source URL and HTTP-only image preview fixtures. No script execution, active unsafe link or insecure preview was allowed.
- Docker integration job: PASS, including live Tika PDF extraction, category/filter API, explicit external-provider opt-in, synthetic suppression and retention deletion, and both 1,000-document benchmarks.
- OpenSearch scale: P50/P95/P99 24.09/69.45/69.45 ms; 36.01 estimated q/s; P@10/R@10/nDCG@10 1.0000/0.0996/1.0000.
- Solr scale: P50/P95/P99 12.39/50.71/50.71 ms; 60.42 estimated q/s; same relevance scores.
- Artifact ID `15116899532`, SHA-256 `5440ccf951e48b399d9b74fc6b81cdc0d5b20e69b977e4e75fc02106d1b930a4`, expires 2026-12-10.

Benchmark latency varies between disposable CI runs; do not treat these short synthetic measurements as a production ranking or backend decision.
