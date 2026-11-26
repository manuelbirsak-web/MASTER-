#!/usr/bin/env python3
"""Exercise suppression and retention preview/deletion on disposable synthetic index records."""
from __future__ import annotations
import csv
import json
import tempfile
from pathlib import Path

from apply_retention import retention_query
from apply_suppressions import suppression_query
from ingest_crawl_results import request, validate_endpoint


def count(base: str, index: str, query: dict) -> int:
    status, body = request(base + "/" + index + "/_count", "POST", json.dumps({"query": query}).encode())
    if status != 200:
        raise RuntimeError("lifecycle preview count failed")
    return int(json.loads(body).get("count", 0))


def delete(base: str, index: str, query: dict) -> int:
    status, body = request(base + "/" + index + "/_delete_by_query?conflicts=proceed&refresh=true", "POST", json.dumps({"query": query}).encode())
    result = json.loads(body)
    if status not in (200, 201) or result.get("failures") or result.get("timed_out"):
        raise RuntimeError("lifecycle delete-by-query failed or timed out")
    return int(result.get("deleted", 0))


def index_record(base: str, index: str, record: dict) -> None:
    url = base + "/" + index + "/_doc/" + record["id"]
    status, _body = request(url, "PUT", json.dumps(record).encode())
    if status not in (200, 201):
        raise RuntimeError("could not create lifecycle fixture")
    request(base + "/" + index + "/_refresh", "POST", b"{}")


def main() -> int:
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:9200")
    parser.add_argument("--index", default="private-search-benchmark")
    args = parser.parse_args()
    base = validate_endpoint(args.base_url)
    index = args.index
    index_record(base, index, {"id": "lifecycle-suppression-fixture", "title": "Takedown fixture", "body": "synthetic suppression", "url": "https://fixture.invalid/takedown", "canonical_url": "https://fixture.invalid/takedown", "source_id": "suppression-fixture", "content_type": "text/html", "fetched_at": "2026-11-26T10:00:00Z"})
    with tempfile.TemporaryDirectory() as folder:
        suppression_path = Path(folder) / "suppression.json"
        suppression_path.write_text(json.dumps({"urls": [], "domains": [], "source_ids": ["suppression-fixture"], "decisions": [{"kind": "source_ids", "value": "suppression-fixture", "reason": "synthetic test", "ticket": "CI-RETENTION"}]}), encoding="utf-8")
        sq = suppression_query(json.loads(suppression_path.read_text(encoding="utf-8")))
        if count(base, index, sq) != 1 or delete(base, index, sq) != 1 or count(base, index, sq) != 0:
            raise RuntimeError("suppression preview/deletion verification failed")
        print("PASS: synthetic source takedown preview and delete-by-query verified.")
        retention_path = Path(folder) / "registry.csv"
        with retention_path.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=["source_id", "domain", "source_type", "terms_url", "robots_url", "permission_status", "retention_days"])
            writer.writeheader()
            writer.writerow({"source_id": "retention-fixture", "domain": "fixture.invalid", "source_type": "web", "terms_url": "https://fixture.invalid/terms", "robots_url": "https://fixture.invalid/robots.txt", "permission_status": "approved", "retention_days": 30})
        index_record(base, index, {"id": "lifecycle-retention-fixture", "title": "Retention fixture", "body": "synthetic retention", "url": "https://fixture.invalid/expired", "canonical_url": "https://fixture.invalid/expired", "source_id": "retention-fixture", "content_type": "text/html", "fetched_at": "2020-01-01T00:00:00Z"})
        rq = retention_query(str(retention_path))
        if count(base, index, rq) != 1 or delete(base, index, rq) != 1 or count(base, index, rq) != 0:
            raise RuntimeError("retention preview/deletion verification failed")
        print("PASS: synthetic per-source retention preview and delete-by-query verified.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
