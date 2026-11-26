#!/usr/bin/env python3
"""Run the same query set against OpenSearch or Solr and emit relevance metrics.

Uses only the Python standard library. This runner assumes the benchmark corpus
has already been indexed with a stable `id` field and `title` / `body` text.
It never prints credentials or complete result documents.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_QUERIES = ROOT / "benchmark" / "queries.json"


def _unique(results: list[str]) -> list[str]:
    # Deduplicate while preserving ranking order.
    return list(dict.fromkeys(item for item in results if item))


def precision_at_k(results: list[str], relevant: set[str], k: int = 10) -> float:
    if k <= 0:
        raise ValueError("k must be positive")
    top = _unique(results)[:k]
    return sum(1 for item in top if item in relevant) / k


def recall_at_k(results: list[str], relevant: set[str], k: int = 10) -> float:
    if k <= 0:
        raise ValueError("k must be positive")
    if not relevant:
        return 0.0
    return len(set(_unique(results)[:k]) & relevant) / len(relevant)


def ndcg_at_k(results: list[str], relevant: set[str], k: int = 10) -> float:
    if k <= 0:
        raise ValueError("k must be positive")
    # Binary relevance for this smoke corpus; graded judgments are added in the
    # expanded benchmark dataset.
    top = _unique(results)[:k]
    dcg = sum((1.0 / math.log2(rank + 2)) for rank, item in enumerate(top) if item in relevant)
    ideal_count = min(len(relevant), k)
    ideal = sum(1.0 / math.log2(rank + 2) for rank in range(ideal_count))
    return dcg / ideal if ideal else 0.0


def _request(url: str, payload: dict | None = None, timeout: float = 10.0) -> dict:
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    headers = {"Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method="GET" if data is None else "POST")
    with urllib.request.urlopen(req, timeout=timeout) as response:
        if response.status < 200 or response.status >= 300:
            raise RuntimeError(f"HTTP status {response.status}")
        return json.loads(response.read().decode("utf-8"))


def _escape_query(value: str) -> str:
    # Conservative escaping for Solr's query parser.
    special = set(r'+-&&||!(){}[]^"~*?:\\/')
    return "".join("\\" + ch if ch in special else ch for ch in value)


def search_opensearch(base_url: str, index: str, query: str, rows: int, timeout: float) -> list[str]:
    url = base_url.rstrip("/") + "/" + urllib.parse.quote(index) + "/_search"
    payload = {"size": rows, "query": {"multi_match": {"query": query, "fields": ["title^3", "body"]}}}
    data = _request(url, payload, timeout)
    hits = data.get("hits", {}).get("hits", [])
    return [str(hit.get("_source", {}).get("id", hit.get("_id", ""))) for hit in hits]


def search_solr(base_url: str, core: str, query: str, rows: int, timeout: float) -> list[str]:
    params = urllib.parse.urlencode({
        "q": _escape_query(query),
        "defType": "edismax",
        "qf": "title_t^3 body_t",
        "fl": "id",
        "rows": str(rows),
        "wt": "json",
    })
    url = base_url.rstrip("/") + "/solr/" + urllib.parse.quote(core) + "/select?" + params
    data = _request(url, timeout=timeout)
    return [str(doc.get("id", "")) for doc in data.get("response", {}).get("docs", [])]


def percentile(values: list[float], percentile_value: float) -> float | None:
    if not values:
        return None
    if not 0 < percentile_value <= 100:
        raise ValueError("percentile must be in (0, 100]")
    ordered = sorted(values)
    index = max(0, math.ceil((percentile_value / 100) * len(ordered)) - 1)
    return ordered[index]

def run(args: argparse.Namespace) -> list[dict]:
    queries = json.loads(Path(args.queries).read_text(encoding="utf-8"))["queries"]
    search = search_opensearch if args.backend == "opensearch" else search_solr
    target = args.index if args.backend == "opensearch" else args.core
    rows = []
    for item in queries:
        started = time.perf_counter()
        try:
            results = search(args.base_url, target, item["query"], args.rows, args.timeout)
            elapsed_ms = (time.perf_counter() - started) * 1000
            relevant = set(item["relevant"])
            rows.append({
                "query_id": item["id"],
                "status": "PASS",
                "latency_ms": round(elapsed_ms, 2),
                "result_count": len([x for x in results if x]),
                "precision_at_10": round(precision_at_k(results, relevant), 4),
                "recall_at_10": round(recall_at_k(results, relevant), 4),
                "ndcg_at_10": round(ndcg_at_k(results, relevant), 4),
                "error": "",
            })
        except (urllib.error.URLError, TimeoutError, ValueError, RuntimeError) as exc:
            rows.append({
                "query_id": item["id"], "status": "FAIL", "latency_ms": None,
                "result_count": 0, "precision_at_10": 0.0, "recall_at_10": 0.0,
                "ndcg_at_10": 0.0, "error": type(exc).__name__,
            })
    return rows


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backend", choices=("opensearch", "solr"), required=True)
    parser.add_argument("--base-url", required=True, help="Local/test endpoint; do not include credentials.")
    parser.add_argument("--index", default="private-search-benchmark")
    parser.add_argument("--core", default="private-search-benchmark")
    parser.add_argument("--queries", default=str(DEFAULT_QUERIES))
    parser.add_argument("--rows", type=int, default=50)
    parser.add_argument("--timeout", type=float, default=10.0)
    parser.add_argument("--output", default="benchmark-results.json")
    args = parser.parse_args()
    base = urllib.parse.urlsplit(args.base_url)
    if base.scheme not in ("http", "https") or not base.hostname or base.username or base.password or base.query or base.fragment:
        parser.error("--base-url must be an http(s) URL without embedded credentials, query or fragment")
    if args.rows < 10 or args.timeout <= 0:
        parser.error("--rows must be >= 10 and --timeout must be positive")
    results = run(args)
    latencies = [r["latency_ms"] for r in results if r["latency_ms"] is not None]
    passed_rows = [row for row in results if row["status"] == "PASS"]
    total_latency = sum(latencies)
    summary = {
        "backend": args.backend,
        "base_url": urllib.parse.urlsplit(args.base_url)._replace(query="", fragment="").geturl(),
        "query_count": len(results),
        "passed": len(passed_rows),
        "failed": sum(r["status"] == "FAIL" for r in results),
        "p50_latency_ms": round(median(latencies), 2) if latencies else None,
        "p95_latency_ms": round(percentile(latencies, 95), 2) if latencies else None,
        "p99_latency_ms": round(percentile(latencies, 99), 2) if latencies else None,
        "queries_per_second": round((len(latencies) * 1000) / total_latency, 2) if total_latency else None,
        "avg_precision_at_10": round(sum(row["precision_at_10"] for row in passed_rows) / len(passed_rows), 4) if passed_rows else 0.0,
        "avg_recall_at_10": round(sum(row["recall_at_10"] for row in passed_rows) / len(passed_rows), 4) if passed_rows else 0.0,
        "avg_ndcg_at_10": round(sum(row["ndcg_at_10"] for row in passed_rows) / len(passed_rows), 4) if passed_rows else 0.0,
        "results": results,
    }
    Path(args.output).write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "results"}, indent=2))
    return 0 if summary["failed"] == 0 else 2


if __name__ == "__main__":
    sys.exit(main())
