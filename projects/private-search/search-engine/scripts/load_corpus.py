#!/usr/bin/env python3
"""Load the versioned synthetic corpus into a local OpenSearch or Solr test index."""
from __future__ import annotations

import argparse
import json
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CORPUS = ROOT / "benchmark" / "corpus.json"


def request(url: str, method: str, body: bytes | None = None, content_type: str = "application/json") -> tuple[int, str]:
    headers = {"Accept": "application/json"}
    if body is not None:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            return response.status, response.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode("utf-8", errors="replace")


def validate_base_url(value: str) -> str:
    parsed = urllib.parse.urlsplit(value)
    if parsed.scheme not in ("http", "https") or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError("base URL must be http(s), with a hostname and without credentials, query or fragment")
    return value.rstrip("/")


def load_opensearch(base_url: str, index: str, docs: list[dict]) -> int:
    root = base_url + "/" + urllib.parse.quote(index)
    status, body = request(root, "PUT", json.dumps({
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
    }).encode())
    if status not in (200, 201):
        try:
            error_type = json.loads(body).get("error", {}).get("type", "")
        except (TypeError, ValueError):
            error_type = ""
        if not (status == 400 and error_type == "resource_already_exists_exception"):
            raise RuntimeError(f"OpenSearch index setup failed: HTTP {status}")
    lines = []
    for doc in docs:
        lines.append(json.dumps({"index": {"_index": index, "_id": doc["id"]}}))
        lines.append(json.dumps(doc, ensure_ascii=False))
    payload = ("\n".join(lines) + "\n").encode("utf-8")
    status, body = request(base_url + "/_bulk", "POST", payload, "application/x-ndjson")
    if status not in (200, 201):
        raise RuntimeError(f"OpenSearch bulk load failed: HTTP {status}")
    response = json.loads(body)
    if response.get("errors"):
        raise RuntimeError("OpenSearch reported one or more bulk indexing errors")
    request(root + "/_refresh", "POST", b"{}")
    return len(docs)


def load_solr(base_url: str, core: str, docs: list[dict]) -> int:
    url = base_url + "/solr/" + urllib.parse.quote(core) + "/update?commit=true"
    # Solr's _default configset exposes *_t as analyzed text_general fields
    # and *_s as stored strings. This keeps the smoke test self-contained.
    solr_docs = []
    for doc in docs:
        solr_docs.append({
            "id": doc["id"],
            "title_t": doc["title"],
            "body_t": doc["body"],
            "url_s": doc["url"],
            "source_id_s": doc.get("source_id", ""),
            "content_type_s": doc.get("content_type", "")
        })
    status, body = request(url, "POST", json.dumps(solr_docs, ensure_ascii=False).encode("utf-8"))
    if status not in (200, 201):
        raise RuntimeError(f"Solr load failed: HTTP {status}")
    response = json.loads(body)
    if response.get("responseHeader", {}).get("status", 0) != 0:
        raise RuntimeError("Solr reported an indexing error")
    return len(docs)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backend", choices=("opensearch", "solr"), required=True)
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--index", default="private-search-benchmark")
    parser.add_argument("--core", default="private-search-benchmark")
    parser.add_argument("--corpus", default=str(DEFAULT_CORPUS))
    args = parser.parse_args()
    try:
        base_url = validate_base_url(args.base_url)
        docs = json.loads(Path(args.corpus).read_text(encoding="utf-8"))["documents"]
        if not docs or any(not all(key in doc for key in ("id", "title", "body", "url")) for doc in docs):
            raise ValueError("corpus must contain documents with id, title, body and url")
        count = load_opensearch(base_url, args.index, docs) if args.backend == "opensearch" else load_solr(base_url, args.core, docs)
    except (OSError, ValueError, RuntimeError, urllib.error.URLError) as exc:
        print(f"Corpus load failed: {type(exc).__name__}")
        return 2
    print(json.dumps({"backend": args.backend, "indexed_documents": count, "status": "PASS"}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
