#!/usr/bin/env python3
"""Ingest crawler JSONL records into a first-party OpenSearch index."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import urllib.error
import urllib.parse
import sys
import urllib.request
from pathlib import Path

from suppression import is_suppressed, load_suppressions


MAX_BULK_BYTES = 10 * 1024 * 1024


def approved_source_ids(registry_path: str) -> dict[str, str]:
    approved = {}
    with Path(registry_path).open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row.get("permission_status", "").strip().lower() != "approved":
                continue
            if any(not row.get(field, "").strip() for field in ("reviewed_at", "terms_url", "robots_url", "opt_out_contact")):
                continue
            domain = row.get("domain", "").strip().lower().rstrip(".")
            terms = urllib.parse.urlsplit(row.get("terms_url", "").strip())
            robots = urllib.parse.urlsplit(row.get("robots_url", "").strip())
            if not domain or terms.scheme != "https" or terms.hostname != domain:
                continue
            if terms.username or terms.password or terms.query or terms.fragment:
                continue
            if robots.scheme != "https" or robots.hostname != domain or robots.path != "/robots.txt":
                continue
            if robots.username or robots.password or robots.query or robots.fragment:
                continue
            approved[domain] = row.get("source_id", "").strip() or domain
    return approved


def validate_endpoint(value: str) -> str:
    parsed = urllib.parse.urlsplit(value)
    if parsed.scheme != "http" or parsed.hostname not in {"127.0.0.1", "localhost", "::1"}:
        raise ValueError("OpenSearch endpoint must be local loopback HTTP")
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError("endpoint cannot contain credentials, query or fragment")
    if parsed.port not in (None, 9200):
        raise ValueError("only the local OpenSearch port 9200 is allowed")
    return value.rstrip("/")


def approved_source_types(registry_path: str) -> dict[str, str]:
    source_types = {}
    with Path(registry_path).open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row.get("permission_status", "").strip().lower() != "approved":
                continue
            domain = row.get("domain", "").strip().lower().rstrip(".")
            source_type = row.get("source_type", "").strip().lower()
            if domain and source_type:
                source_types[domain] = source_type
    return source_types

def build_document(record: dict, source_ids: dict[str, str], source_types: dict[str, str] | None = None) -> dict | None:
    if record.get("status") != 200 or not record.get("url"):
        return None
    original_url = record["url"]
    parsed = urllib.parse.urlsplit(original_url)
    host = (parsed.hostname or "").lower().rstrip(".")
    if parsed.scheme != "https" or host not in source_ids:
        return None
    # Never retain credential-bearing source URLs in the index or provenance.
    try:
        if parsed.username or parsed.password or parsed.port not in (None, 443):
            return None
    except ValueError:
        return None
    if record.get("content_type") not in {"text/html", "text/plain", "application/pdf"}:
        return None
    canonical_candidate = record.get("canonical_url") or record.get("final_url") or original_url
    parsed_canonical = urllib.parse.urlsplit(canonical_candidate)
    canonical_host = (parsed_canonical.hostname or "").lower().rstrip(".")
    canonical_url = (
        canonical_candidate
        if parsed_canonical.scheme == "https"
        and canonical_host in source_ids
        and not parsed_canonical.username
        and not parsed_canonical.password
        else original_url
    )
    media_candidates = []
    for item in record.get("media_candidates", []):
        media_url = item.get("url", "") if isinstance(item, dict) else ""
        parsed_media = urllib.parse.urlsplit(media_url)
        if parsed_media.scheme == "https" and parsed_media.hostname and not parsed_media.username and not parsed_media.password:
            media_candidates.append(item)
    digest = record.get("sha256") or hashlib.sha256(original_url.encode()).hexdigest()
    return {
        "id": hashlib.sha256((original_url + digest).encode()).hexdigest(),
        "title": str(record.get("title") or "")[:500],
        "body": str(record.get("text") or "")[:200000],
        "url": original_url,
        "canonical_url": canonical_url,
        "source_id": source_ids[host],
        "source_type": (source_types or {}).get(host, "web"),
        "language": str(record.get("language") or "")[:16],
        "content_type": record["content_type"],
        "fetched_at": record.get("fetched_at"),
        "content_hash": digest,
        "provenance": record.get("provenance", "crawler"),
        "media_candidates": media_candidates
    }


def request(url: str, method: str, body: bytes | None = None, content_type: str = "application/json") -> tuple[int, str]:
    headers = {"Accept": "application/json"}
    if body is not None:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=15) as response:
        return response.status, response.read().decode("utf-8", errors="replace")


def merge_media_results(docs: list[dict], media_results: list[dict]) -> list[dict]:
    verified = {}
    for item in media_results:
        if not item.get("mime_verified") or not item.get("source_page") or not item.get("url"):
            continue
        verified[(item["source_page"], item.get("source_page_hash", ""), item["url"])] = item
    for doc in docs:
        enriched = []
        for candidate in doc.get("media_candidates", []):
            key = (doc["url"], doc.get("content_hash", ""), candidate.get("url"))
            evidence = verified.get(key)
            updated = dict(candidate)
            if evidence:
                updated.update({
                    "verification_status": evidence.get("verification_status", "FETCHED_AND_MIME_VERIFIED"),
                    "verified_content_type": evidence.get("content_type"),
                    "mime_verified": True,
                    "dimensions_verified": bool(evidence.get("dimensions_verified")),
                    "width": evidence.get("width"),
                    "height": evidence.get("height"),
                    "byte_size": evidence.get("byte_size"),
                    "asset_sha256": evidence.get("sha256"),
                    "largest_verified_candidate_on_page": bool(evidence.get("largest_verified_candidate_on_page")),
                    "original_asset_status": "NOT_ASSERTED"
                })
            enriched.append(updated)
        doc["media_candidates"] = enriched
    return docs


def ingest(base_url: str, index: str, docs: list[dict]) -> int:
    if not docs:
        return 0
    root = base_url + "/" + urllib.parse.quote(index)
    mapping = {
        "mappings": {"properties": {
            "id": {"type": "keyword"},
            "title": {"type": "text"},
            "body": {"type": "text"},
            "url": {"type": "keyword"},
            "canonical_url": {"type": "keyword"},
            "source_id": {"type": "keyword"},
            "source_type": {"type": "keyword"},
            "language": {"type": "keyword"},
            "content_type": {"type": "keyword"},
            "fetched_at": {"type": "date"},
            "content_hash": {"type": "keyword"},
            "provenance": {"type": "keyword"},
            "media_candidates": {"type": "nested", "properties": {
                "url": {"type": "keyword"},
                "source": {"type": "keyword"},
                "declared_width": {"type": "integer"},
                "declared_height": {"type": "integer"},
                "alt": {"type": "text"},
                "verification_status": {"type": "keyword"},
                "classification": {"type": "keyword"},
                "verified_content_type": {"type": "keyword"},
                "mime_verified": {"type": "boolean"},
                "dimensions_verified": {"type": "boolean"},
                "width": {"type": "integer"},
                "height": {"type": "integer"},
                "byte_size": {"type": "long"},
                "asset_sha256": {"type": "keyword"},
                "largest_verified_candidate_on_page": {"type": "boolean"},
                "original_asset_status": {"type": "keyword"}
            }}
        }}
    }
    status, body = request(root, "PUT", json.dumps(mapping).encode())
    if status not in (200, 201):
        try:
            error_type = json.loads(body).get("error", {}).get("type", "")
        except ValueError:
            error_type = ""
        if not (status == 400 and error_type == "resource_already_exists_exception"):
            raise RuntimeError(f"index setup failed: HTTP {status}")
    lines = []
    for doc in docs:
        lines.extend((json.dumps({"index": {"_index": index, "_id": doc["id"]}}), json.dumps(doc, ensure_ascii=False)))
    payload = ("\n".join(lines) + "\n").encode("utf-8")
    if len(payload) > MAX_BULK_BYTES:
        raise ValueError("bulk payload exceeds 10 MiB; split the input file into smaller batches")
    status, body = request(base_url + "/_bulk", "POST", payload, "application/x-ndjson")
    if status not in (200, 201):
        raise RuntimeError(f"bulk ingestion failed: HTTP {status}")
    result = json.loads(body)
    if result.get("errors"):
        raise RuntimeError("OpenSearch reported bulk item errors")
    request(root + "/_refresh", "POST", b"{}")
    return len(docs)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, help="Crawler JSONL output.")
    parser.add_argument("--registry", required=True, help="Reviewed source registry.")
    parser.add_argument("--base-url", default="http://127.0.0.1:9200")
    parser.add_argument("--index", default="private-search-content")
    parser.add_argument("--media-results", default=None, help="Optional JSONL output from media_probe.py.")
    parser.add_argument("--suppression-file", default=None, help="Optional suppression registry; matching URLs/domains/source IDs are excluded.")
    args = parser.parse_args()
    try:
        base_url = validate_endpoint(args.base_url)
        source_ids = approved_source_ids(args.registry)
        source_types = approved_source_types(args.registry)
        if not source_ids:
            raise ValueError("no reviewed, approved source registry entries")
        records = [json.loads(line) for line in Path(args.input).read_text(encoding="utf-8").splitlines() if line.strip()]
        suppressions = load_suppressions(args.suppression_file)
        docs = []
        for record in records:
            doc = build_document(record, source_ids, source_types)
            if doc and not is_suppressed(doc, doc["source_id"], suppressions):
                docs.append(doc)
        if args.media_results:
            media_records = [json.loads(line) for line in Path(args.media_results).read_text(encoding="utf-8").splitlines() if line.strip()]
            docs = merge_media_results(docs, media_records)
        count = ingest(base_url, args.index, docs)
    except (OSError, ValueError, RuntimeError, urllib.error.URLError) as exc:
        print(json.dumps({"status": "ERROR", "error_type": type(exc).__name__}))
        return 2
    print(json.dumps({"status": "PASS", "indexed": count, "skipped": len(records) - count}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
