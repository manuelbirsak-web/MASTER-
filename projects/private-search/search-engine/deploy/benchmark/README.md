# Local index benchmark stack

Pinned development images:
- OpenSearch 3.10.1
- Apache Solr 10.1.0

These are current stable versions verified against the official release pages on 25 Nov 2026. Re-check supported versions and security advisories before each new benchmark cycle.

## Start both engines

From this directory:

```bash
docker compose up -d
docker compose ps
```

Wait until both services are ready:
- OpenSearch: `http://127.0.0.1:9200`
- Solr: `http://127.0.0.1:8983/solr/#/private-search-benchmark`

Security is disabled in this stack solely to support a local smoke test. Both host ports bind to loopback. Do not expose the services to a LAN, public network, tunnel or reverse proxy.

## Load the same synthetic corpus

From `projects/private-search/search-engine/`:

```bash
python scripts/load_corpus.py --backend opensearch --base-url http://127.0.0.1:9200
python scripts/load_corpus.py --backend solr --base-url http://127.0.0.1:8983
```

## Run the same query set

```bash
python scripts/benchmark_search.py --backend opensearch --base-url http://127.0.0.1:9200 --output opensearch-smoke.json
python scripts/benchmark_search.py --backend solr --base-url http://127.0.0.1:8983 --output solr-smoke.json
```

Solr uses the `_default` configset's analyzed `*_t` dynamic fields; the loader maps `title` and `body` to `title_t` and `body_t`. OpenSearch uses explicit `title` and `body` mappings.

## Stop

```bash
docker compose down
```

Volumes are retained. Add `-v` only when intentionally discarding all benchmark index data.

The bundled corpus is a smoke fixture, not a representative search-quality benchmark. It is not evidence for production selection.
