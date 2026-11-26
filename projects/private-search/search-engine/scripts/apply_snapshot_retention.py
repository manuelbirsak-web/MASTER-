#!/usr/bin/env python3
"""Preview or explicitly delete expired successful snapshots from one local OpenSearch repository."""
from __future__ import annotations
import argparse
import json
import re
import time
import urllib.parse

from ingest_crawl_results import request, validate_endpoint

NAME_RE = re.compile(r"^[a-z0-9][a-z0-9._-]{0,254}$")


def select_expired_snapshots(payload: dict, prefix: str, retention_days: int, now_ms: int, index_name: str) -> list[str]:
    if not isinstance(payload, dict) or not isinstance(payload.get("snapshots"), list):
        raise ValueError("snapshot response has invalid structure")
    if not prefix or len(prefix) > 128 or any(ch not in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-" for ch in prefix):
        raise ValueError("snapshot prefix must be a non-empty safe literal")
    if retention_days < 1 or retention_days > 36500:
        raise ValueError("retention_days must be between 1 and 36500")
    cutoff = now_ms - retention_days * 86400 * 1000
    expired = []
    for item in payload["snapshots"]:
        if not isinstance(item, dict):
            continue
        name = item.get("snapshot")
        if not isinstance(name, str) or not name.startswith(prefix):
            continue
        if item.get("state") != "SUCCESS":
            continue
        indices = item.get("indices")
        if not isinstance(indices, list) or not all(isinstance(value, str) for value in indices) or set(indices) != {index_name}:
            continue
        if item.get("include_global_state") is not False:
            continue
        started = item.get("start_time_in_millis")
        if not isinstance(started, int) or started < 0:
            continue
        if started < cutoff:
            expired.append(name)
    return sorted(set(expired))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:9200")
    parser.add_argument("--repository", required=True)
    parser.add_argument("--prefix", required=True, help="Only snapshots with this exact name prefix are eligible.")
    parser.add_argument("--index", required=True, help="Snapshot must contain exactly this one index.")
    parser.add_argument("--retention-days", required=True, type=int)
    parser.add_argument("--apply", action="store_true", help="Delete eligible snapshots; without this flag only preview.")
    args = parser.parse_args()
    if not NAME_RE.fullmatch(args.repository):
        parser.error("repository name contains unsafe characters")
    if not 1 <= args.retention_days <= 36500:
        parser.error("--retention-days must be between 1 and 36500")
    base = validate_endpoint(args.base_url)
    repo = urllib.parse.quote(args.repository, safe="")
    status, body = request(base + "/_snapshot/" + repo + "/_all", "GET")
    if status != 200:
        raise RuntimeError("could not list snapshots")
    eligible = select_expired_snapshots(json.loads(body), args.prefix, args.retention_days, int(time.time() * 1000), args.index)
    if not args.apply:
        print(json.dumps({"status": "PREVIEW_ONLY", "repository": args.repository, "eligible_snapshots": eligible, "count": len(eligible)}))
        return 0
    deleted = []
    for name in eligible:
        encoded = urllib.parse.quote(name, safe="")
        delete_status, delete_body = request(base + "/_snapshot/" + repo + "/" + encoded, "DELETE")
        if delete_status not in (200, 202):
            raise RuntimeError("snapshot deletion failed for " + name)
        result = json.loads(delete_body) if delete_body else {}
        if result.get("acknowledged") is False or result.get("accepted") is False:
            raise RuntimeError("snapshot deletion was not acknowledged for " + name)
        deleted.append(name)
    print(json.dumps({"status": "PASS", "repository": args.repository, "deleted_snapshots": deleted, "count": len(deleted)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
