#!/usr/bin/env python3
"""Preview or apply suppression decisions to the local OpenSearch index."""
from __future__ import annotations

import argparse
import json
import urllib.parse

from ingest_crawl_results import request, validate_endpoint
from suppression import load_suppressions


def suppression_query(registry: dict) -> dict:
    clauses = []
    for url in registry["urls"]:
        clauses.extend([{"term": {"url": url}}, {"term": {"canonical_url": url}}])
    for source_id in registry["source_ids"]:
        clauses.append({"term": {"source_id": source_id}})
    for domain in registry["domains"]:
        safe = domain.lower().rstrip(".")
        clauses.extend([
            {"wildcard": {"url": {"value": "https://" + safe + "/*"}}},
            {"wildcard": {"url": {"value": "https://*." + safe + "/*"}}},
            {"wildcard": {"canonical_url": {"value": "https://" + safe + "/*"}}},
            {"wildcard": {"canonical_url": {"value": "https://*." + safe + "/*"}}}
        ])
    if not clauses:
        return {"match_none": {}}
    return {"bool": {"should": clauses, "minimum_should_match": 1}}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", required=True)
    parser.add_argument("--base-url", default="http://127.0.0.1:9200")
    parser.add_argument("--index", default="private-search-content")
    parser.add_argument("--apply", action="store_true", help="Actually delete matching indexed documents; without this flag only a count is returned.")
    args = parser.parse_args()
    base = validate_endpoint(args.base_url)
    registry = load_suppressions(args.registry)
    query = suppression_query(registry)
    root = base + "/" + urllib.parse.quote(args.index)
    if args.apply:
        status, body = request(root + "/_delete_by_query?conflicts=proceed&refresh=true", "POST", json.dumps({"query": query}).encode())
        result = json.loads(body)
        if status not in (200, 201) or result.get("failures"):
            raise RuntimeError("suppression delete-by-query did not complete cleanly")
        print(json.dumps({"status": "PASS", "deleted": result.get("deleted", 0), "timed_out": result.get("timed_out", False)}))
    else:
        status, body = request(root + "/_count", "POST", json.dumps({"query": query}).encode())
        if status != 200:
            raise RuntimeError("suppression preview count failed")
        print(json.dumps({"status": "PREVIEW_ONLY", "matching_documents": json.loads(body).get("count", 0)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
