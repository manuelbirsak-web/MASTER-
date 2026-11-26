#!/usr/bin/env python3
"""Preview or apply per-source retention expiry to the local OpenSearch index."""
from __future__ import annotations
import argparse
import csv
import json
import urllib.parse
from pathlib import Path

from ingest_crawl_results import request, validate_endpoint


def retention_query(registry_path: str) -> dict:
    clauses = []
    with Path(registry_path).open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row.get("permission_status", "").strip().lower() != "approved":
                continue
            source_id = row.get("source_id", "").strip()
            try:
                days = int(row.get("retention_days", ""))
            except (TypeError, ValueError) as exc:
                raise ValueError("approved source has invalid retention_days") from exc
            if not source_id or days < 1 or days > 36500:
                raise ValueError("approved source has invalid retention policy")
            clauses.append({"bool": {"must": [
                {"term": {"source_id": source_id}},
                {"range": {"fetched_at": {"lt": "now-" + str(days) + "d"}}}
            ]}})
    return {"bool": {"should": clauses, "minimum_should_match": 1}} if clauses else {"match_none": {}}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", required=True)
    parser.add_argument("--base-url", default="http://127.0.0.1:9200")
    parser.add_argument("--index", default="private-search-content")
    parser.add_argument("--apply", action="store_true", help="Delete expired indexed records; without this flag only a count is returned.")
    args = parser.parse_args()
    base = validate_endpoint(args.base_url)
    query = retention_query(args.registry)
    root = base + "/" + urllib.parse.quote(args.index)
    if args.apply:
        status, body = request(root + "/_delete_by_query?conflicts=proceed&refresh=true", "POST", json.dumps({"query": query}).encode())
        result = json.loads(body)
        if status not in (200, 201) or result.get("failures"):
            raise RuntimeError("retention delete-by-query did not complete cleanly")
        print(json.dumps({"status": "PASS", "deleted": result.get("deleted", 0), "timed_out": result.get("timed_out", False)}))
    else:
        status, body = request(root + "/_count", "POST", json.dumps({"query": query}).encode())
        if status != 200:
            raise RuntimeError("retention preview count failed")
        print(json.dumps({"status": "PREVIEW_ONLY", "expired_documents": json.loads(body).get("count", 0)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
