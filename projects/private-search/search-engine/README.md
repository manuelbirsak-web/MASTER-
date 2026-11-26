# PRIVATE SEARCH — Search Engine

Status: BUILD IN PROGRESS · 26 Nov 2026  
Workstream branch: `private-search/search-engine-v1`

This is a separate workstream from the existing iPhone VPN / hide.me / SimpleMDM implementation. The existing `projects/private-search/ios-vpn/` files and checkpoints are preserved unchanged.

## Objective

Build a self-hostable, privacy-first search platform that combines:
1. metasearch across independent external search providers;
2. an independently operated crawler and source-discovery pipeline;
3. a first-party searchable index;
4. specialized discovery for web pages, forums, images, video and documents;
5. source provenance, canonical URLs, deduplication and quality/ranking controls.

The goal is not to reimplement every mature component. Reuse proven open-source components where they satisfy requirements; build the missing integration, indexing, media-resolution, ranking and user-experience layers. The 1,000-document synthetic comparison benchmark is implemented; a production backend has not been selected.

## Initial architecture hypothesis

- **SearXNG** — metasearch/router and initial user-facing search backend.
- **Apache Nutch 1.23** — candidate crawler; compare its JDK 17 / optional Hadoop footprint with the targeted fetcher before adoption.
- **OpenSearch or Apache Solr** — candidate first-party index. Select one only after a reproducible benchmark; do not operate both by default.
- **Apache Tika / dedicated parsers** — candidate document and metadata extraction.
- **Custom source registry, discovery, media resolver and ranking layer** — first-party capabilities.
- **DNS-pinned HTTPS crawler transport** — resolves each destination at connection time, rejects any non-public DNS answer, connects directly to the selected validated IP, and retains TLS hostname verification. Environment HTTP proxies are disabled for crawler requests.

Brave Search API, Mojeek, Marginalia and Common Crawl are candidate external discovery/data sources. Their commercial terms, data-use rights, rate limits, storage rights and technical integration must be verified before production use.

## Non-negotiable principles

- Privacy by design; no user profiling or unnecessary query retention.
- Self-hostable core and provider-independent orchestration.
- External results and first-party indexed results remain distinguishable.
- Preserve original source URL, canonical URL, fetch time and provenance for every indexed item.
- No claim that a thumbnail is an original/full-resolution asset without verification.
- Respect applicable law, site terms, robots directives and technical access controls; no authentication bypass or access-control circumvention.
- DNS-pinned transport reduces DNS-rebinding/TOCTOU exposure, but production crawler release still requires separately provisioned and verified network-level egress filtering.
- Secrets never enter source control, logs, screenshots or test fixtures.
- Provider failure must degrade gracefully and must not silently erase other result sources.
- No paid API, hosting, domain, or infrastructure commitment without explicit approval.
- Build-first: unknowns and failed first attempts trigger investigation and iteration, not automatic technical BLOCK.
- Production release requires evidence for every mandatory requirement plus independent CRITIC and GUARDIAN.

## Current execution status
Container SBOM manifest and SHA-256 inventory: `sbom/README.md` (five CycloneDX 1.7 files generated; review pending).

Independent MASTER review packet: `governance-review-packet.md` (prepared only; CRITIC/GUARDIAN not executed).

Security/privacy threat model: `privacy-threat-model.md`. Durable benchmark and acceptance evidence: `benchmark-report-2026-11-26.md`.

Release blocker register: `release-blockers.md`. The build remains `NOT_RELEASED` while any mandatory source, host, legal or MASTER governance gate is open.


- Dedicated branch created from the existing PRIVATE SEARCH workstream branch.
- No changes made to the existing iOS VPN files.
- No software deployed, no crawler run, no paid API activated, and no infrastructure provisioned.
- Architecture is a hypothesis pending benchmark and compatibility tests.
- Release status: NOT RELEASED.

## Work products

- `specification.md` — requirement baseline and acceptance criteria.
- `architecture-decision-record.md` — component choices and decision gates.
- `benchmark-plan.md` — reproducible comparison and test corpus.
- `source-registry-template.csv` — source-policy register before crawling.
- `deploy/local-dev/` — loopback-only SearXNG configuration (started and readiness-tested in disposable CI; not deployed on the user's host).
- `deploy/benchmark/` — pinned local OpenSearch 3.10.1, Solr 10.1.0 and Tika 4.2.0 comparison stack (started and integration-tested in disposable CI; not deployed on the user's host).
- `scripts/` — standard-library benchmark runner, corpus loader, policy-gated targeted crawler federated search orchestrator and bounded Apache Tika client.
- `requirements.json` — machine-readable requirement register.
- `run-ledger.json` — durable checkpoint and next actions.

## Local browser UI

Start SearXNG and OpenSearch first, then run from the project directory:

```bash
python scripts/search_api.py
```

Open `http://127.0.0.1:8765`. The server binds only to loopback, does not log requests, sends `Cache-Control: no-store`, and has no query-history store. The browser supports Web, Images, Video, News, Documents and Forums categories, plus provider, date, language and domain filters. It searches the first-party index by default. First-party image results require MIME-verified indexed assets. External image previews remain visibly unverified and load only after an explicit click; preview requests send no referrer. The external-provider toggle must be explicitly enabled to send search terms through SearXNG to external providers.

## Host-level crawler egress guard

A host firewall guard is supplied for a dedicated unprivileged `private-search-crawler` user. It blocks loopback, private, link-local, carrier-grade NAT, documentation, benchmarking and reserved destination ranges for both IPv4 and IPv6, with two narrow exceptions: DNS to exact resolver addresses in `/etc/resolv.conf` (UDP/TCP port 53) and the local Tika parser at `127.0.0.1:9998` (TCP only). It does not change firewall rules until explicitly run as root.

On a dedicated Linux host with `iptables` and `ip6tables`, inspect the script and then apply it:

```bash
sudo bash scripts/configure_crawler_egress_guard.sh
```

Run the crawler only under the dedicated account:

```bash
sudo -u private-search-crawler -- bash scripts/run_crawler_sandbox.sh \
  --registry source-registry-template.csv \
  --url https://approved.example.org/ \
  --contact mailto:ops@example.org \
  --output /var/lib/private-search-crawler/crawl-results.jsonl
```

CI executes `scripts/egress_guard_smoke.sh` on a disposable Ubuntu runner: it installs the rules, proves the dedicated crawler UID cannot connect to an arbitrary loopback listener, can reach only the Tika loopback port, verifies public HTTPS still works, and checks IPv4 metadata/IPv6 ULA deny rules. This is runtime evidence for the script, not proof that the intended production host is configured.

The guard is host runtime state and is not automatically persistent across reboot. Configure and verify persistence with the host's firewall-management system before any crawl. The guard is not yet applied to a production host in this repository workflow; until host-side verification is captured, the network-egress release gate remains open. Never run the crawler as root or bypass this wrapper.
Third-party license/provider review inventory: `third-party-review.md` (inventory only; legal approval remains pending).

## Source governance, suppression and takedown

Reviewed candidate source: `source-review-nasa-earth.md`. It remains `pending`, is excluded from the allowlist, and has not been crawled; do not change it to approved until an operator contact and explicit source approval are recorded.

`source-registry-template.csv` is the allowlist input; an entry is not approved unless a human reviewer explicitly records `permission_status=approved` and the required policy metadata. The application does not auto-approve sources.

`suppression-registry.json` records exact URL, domain or source-ID exclusions with a reason and ticket/reference. Add a decision with:

```bash
python scripts/manage_suppressions.py --registry suppression-registry.json --kind urls --value https://example.org/page --reason "verified takedown" --ticket CASE-123
```

Pass `--suppression-file suppression-registry.json` to ingestion to prevent suppressed records being reintroduced. Preview existing index matches:

```bash
python scripts/apply_suppressions.py --registry suppression-registry.json
```

Deletion is deliberately opt-in and requires an explicit `--apply` after reviewing the preview. See `data-retention-and-takedown.md` for the current retention boundary and operational procedure. Production retention TTLs, backup purging and legal response SLAs remain owner/legal decisions.

## Search filters

The browser exposes provider, time range, language and domain filters. First-party filtering uses indexed `fetched_at`, declared HTML `language` and URL/canonical URL fields; the external adapter maps time range and language to SearXNG and applies a `site:` query for domain restriction. The external-only provider filter remains disabled until the separate external-search opt-in is enabled. Language is source-declared HTML metadata, not inferred language detection; records without that metadata do not match a language filter.

## Ranking and duplicate provenance

Federated results use reciprocal-rank fusion (RRF) with a fixed rank constant of 60. This avoids treating raw scores from unrelated providers as directly comparable. Canonical duplicates are represented once, while every contributing provider/source URL is retained in `provenance_sources` and shown in the UI. The current ranking is explainable rank fusion only; source reliability, calibrated freshness and language/domain relevance still require a judged benchmark corpus before release.

CI also executes `scripts/data_lifecycle_smoke.py` against disposable OpenSearch records to verify preview counts, explicit suppression deletion and per-source retention deletion, followed by zero-match verification. This validates the local index workflow only; it does not purge snapshots/backups or establish a production SLA.

Per-source retention is also supported through `scripts/apply_retention.py`. It uses each approved registry row's `retention_days` and is preview-only unless `--apply` is passed:

```bash
python scripts/apply_retention.py --registry source-registry.csv --index private-search-content
python scripts/apply_retention.py --registry source-registry.csv --index private-search-content --apply
```

For OpenSearch snapshots, `scripts/apply_snapshot_retention.py` provides a separate preview-first cleanup. It only considers successful snapshots older than the configured retention period, matching a required name prefix, containing exactly the named index and explicitly excluding global cluster state. No snapshot is deleted without `--apply`:

```bash
python scripts/apply_snapshot_retention.py --repository private-search-snapshots --prefix private-search-daily- --index private-search-content --retention-days 30
python scripts/apply_snapshot_retention.py --repository private-search-snapshots --prefix private-search-daily- --index private-search-content --retention-days 30 --apply
```

The repository and snapshot naming convention must be configured and backed up before use; this utility has no live snapshot repository to operate on in the current CI environment. Keep snapshot retention and source-record retention as separate policies.

Retention deletion is not backup/snapshot erasure; production backup expiry and the schedule for running this job must be configured separately.

## Search categories

The UI exposes Web, Images, Video, News, Documents and Forums. First-party document search filters PDF records; video/news/forum search filters the reviewed source type stored in the source registry. External categories are mapped to SearXNG categories, but only the engines enabled in the local SearXNG configuration can return results. The initial Wikipedia-only configuration does not imply broad provider coverage.
The CI also runs a separate 1,000-document synthetic scale corpus with 10 fixed relevance queries against both OpenSearch and Solr. It reports P@10, R@10, nDCG@10, p50/p95/p99 latency, estimated query throughput and per-query results, plus Docker CPU/memory and disk snapshots. This is a repeatable synthetic performance/relevance harness, not a substitute for a representative real-source corpus or production load test.

Latest durable benchmark report: `benchmark/results/2026-11-26-ci-348.md`. Solr led the 1,000-document synthetic run, but backend selection remains deferred pending representative real-source judgments and sustained-load evidence.

## Local benchmark smoke test

The benchmark scripts use only Python's standard library. They do not start services or expose a public endpoint. Run the following commands from this project directory:

```bash
cd projects/private-search/search-engine
```

1. Start the local index comparison stack from `deploy/benchmark/`:
   ```bash
   cd deploy/benchmark && docker compose up -d
   ```
   Keep ports bound to loopback; do not expose the security-disabled development instances to a LAN or the internet. On Linux hosts, OpenSearch may require `vm.max_map_count=262144` before startup. In a separate terminal, start SearXNG from `deploy/local-dev/` after copying and editing its `.env.example` as described in that directory's README.
2. Load the synthetic corpus:
   ```bash
   python scripts/load_corpus.py --backend opensearch --base-url http://127.0.0.1:9200
   ```
   Or, with a pre-created Solr core:
   ```bash
   python scripts/load_corpus.py --backend solr --base-url http://127.0.0.1:8983
   ```
3. Run the identical query set:
   ```bash
   python scripts/benchmark_search.py --backend opensearch --base-url http://127.0.0.1:9200
   ```
   Or:
   ```bash
   python scripts/benchmark_search.py --backend solr --base-url http://127.0.0.1:8983
   ```
4. Start the local browser UI/API on loopback:
   ```bash
   python scripts/search_api.py --host 127.0.0.1 --port 8765
   ```
   Open `http://127.0.0.1:8765` on the same host. The API does not log query contents and defaults to the first-party index.
5. Run a real crawl only after an operator contact is configured and an exact source scope is reviewed and marked `approved` in a separate source registry. The NASA candidate in `source-registry-template.csv` is still `pending` and must not be crawled.
   First install the host egress guard:
   ```bash
   sudo bash scripts/configure_crawler_egress_guard.sh
   ```
   Then run the crawler and media probe only through the dedicated unprivileged account and wrappers. Replace every placeholder with a real, monitored contact and a genuinely approved source:
   ```bash
   sudo -u private-search-crawler -- bash scripts/run_crawler_sandbox.sh \
     --registry /path/to/approved-source-registry.csv \
     --url https://approved.example.org/ \
     --contact https://your-domain.example/contact \
     --tika-url http://127.0.0.1:9998 \
     --output /tmp/private-search-crawl.jsonl
   sudo -u private-search-crawler -- bash scripts/run_media_probe_sandbox.sh \
     --input /tmp/private-search-crawl.jsonl \
     --registry /path/to/approved-source-registry.csv \
     --contact https://your-domain.example/contact \
     --output /tmp/private-search-media.jsonl
   python scripts/ingest_crawl_results.py \
     --input /tmp/private-search-crawl.jsonl \
     --registry /path/to/approved-source-registry.csv \
     --media-results /tmp/private-search-media.jsonl \
     --suppression-file suppression-registry.json
   ```
   The egress guard permits only configured DNS resolvers, the local Tika parser port and public destinations; the crawler still enforces HTTPS, robots, exact approved hosts, redirect checks, per-host delay and response-size limits. Ingestion runs separately from the crawler UID so it can reach the loopback-only index. Delete the temporary crawl/media files after successful ingestion and required audit retention.
6. Run unit tests:
   ```bash
   python -m unittest discover -s scripts -p 'test_*.py' -v
   ```

Both benchmark corpora are synthetic. The 8-document smoke corpus validates integration; the 1,000-document/10-query scale corpus validates repeatability and basic relevance/latency instrumentation. Neither represents production content, source diversity, concurrency or scale. Expand and freeze a representative approved-source corpus/query judgment set before selecting a component.
