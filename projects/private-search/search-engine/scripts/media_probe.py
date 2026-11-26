#!/usr/bin/env python3
"""Fetch and verify image candidates from crawler JSONL using approved source hosts."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from polite_crawler import CrawlError, PoliteCrawler, load_approved_domains


def probe_candidates(records: list[dict], crawler: PoliteCrawler) -> list[dict]:
    output = []
    for record in records:
        if not isinstance(record, dict):
            continue
        page_url = record.get("url", "")
        page_hash = record.get("sha256", "")
        candidates = record.get("media_candidates", [])
        if not isinstance(candidates, list):
            continue
        for candidate in candidates:
            url = candidate.get("url") if isinstance(candidate, dict) else None
            if not isinstance(url, str) or not url:
                continue
            if not url:
                continue
            try:
                result = crawler.probe_media(url)
                result["source_page"] = page_url
                result["source_page_hash"] = page_hash
                result["candidate_source"] = candidate.get("source")
                result["candidate_classification"] = candidate.get("classification", "preview_or_candidate")
                output.append(result)
            except (CrawlError, ValueError) as exc:
                output.append({
                    "url": url,
                    "source_page": page_url,
                    "source_page_hash": page_hash,
                    "status": "ERROR",
                    "error": str(exc),
                    "verification_status": "NOT_VERIFIED"
                })
    # Mark the largest fetched candidate for each page without calling it an original.
    grouped: dict[str, list[dict]] = {}
    for item in output:
        if item.get("mime_verified") and item.get("width") and item.get("height"):
            grouped.setdefault(item.get("source_page", ""), []).append(item)
    for items in grouped.values():
        largest = max(items, key=lambda x: x["width"] * x["height"])
        largest["largest_verified_candidate_on_page"] = True
        for item in items:
            item.setdefault("largest_verified_candidate_on_page", False)
    return output


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, help="Crawler JSONL output containing media candidates.")
    parser.add_argument("--registry", required=True, help="Reviewed source registry.")
    parser.add_argument("--contact", required=True, help="Operator email or HTTPS page for crawler User-Agent.")
    parser.add_argument("--output", default="media-probe-results.jsonl")
    parser.add_argument("--delay", type=float, default=2.0)
    parser.add_argument("--max-bytes", type=int, default=10 * 1024 * 1024)
    parser.add_argument("--timeout", type=float, default=10.0)
    args = parser.parse_args()
    if args.delay < 1 or args.max_bytes < 1024 or args.max_bytes > 20 * 1024 * 1024 or args.timeout <= 0:
        parser.error("--delay >=1s, --max-bytes 1 KiB–20 MiB and --timeout >0 are required")
    try:
        domains = load_approved_domains(args.registry)
        if not domains:
            raise ValueError("no reviewed, approved source registry entries")
        records = [json.loads(line) for line in Path(args.input).read_text(encoding="utf-8").splitlines() if line.strip()]
        crawler = PoliteCrawler(domains, args.delay, args.max_bytes, args.timeout, args.contact)
        results = probe_candidates(records, crawler)
        Path(args.output).write_text("".join(json.dumps(item, ensure_ascii=False) + "\n" for item in results), encoding="utf-8")
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(json.dumps({"status": "ERROR", "error_type": type(exc).__name__}))
        return 2
    print(json.dumps({
        "status": "PASS",
        "candidates": len(results),
        "verified": sum(bool(x.get("mime_verified")) for x in results),
        "failed_or_skipped": sum(not x.get("mime_verified") for x in results)
    }))
    return 0


if __name__ == "__main__":
    import sys
    sys.exit(main())
