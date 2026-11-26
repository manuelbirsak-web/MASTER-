#!/usr/bin/env python3
"""Exercise the live loopback search API against the synthetic first-party index."""
from __future__ import annotations

import json
import urllib.request


def main() -> int:
    payload = json.dumps({
        "query": "privacy search",
        "include_external": False,
        "category": "general",
        "filters": {"provider": "first_party_index", "time_range": "week", "language": "nl", "domain": "fixture.invalid"}
    }).encode("utf-8")
    request = urllib.request.Request(
        "http://127.0.0.1:8765/api/search",
        data=payload,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Origin": "http://127.0.0.1:8765"
        }
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        if response.status != 200:
            raise RuntimeError(f"search API returned HTTP {response.status}")
        data = json.loads(response.read().decode("utf-8"))
    if data.get("external_queries_enabled") is not False:
        raise RuntimeError("external provider forwarding was not disabled")
    if not isinstance(data.get("results"), list):
        raise RuntimeError("search API results must be an array")
    if not any(item.get("source") == "first_party_index" and item.get("url", "").endswith("/privacy-metasearch") for item in data["results"]):
        raise RuntimeError("provider/date/language/domain filters did not return the expected first-party record")
    if any(item.get("url", "").endswith("/private-search") for item in data["results"]):
        raise RuntimeError("language filter returned a record with a different declared language")
    if data.get("query_retention") != "disabled":
        raise RuntimeError("query retention is not reported as disabled")
    image_payload = json.dumps({
        "query": "original image resolution",
        "include_external": False,
        "category": "images"
    }).encode("utf-8")
    image_request = urllib.request.Request(
        "http://127.0.0.1:8765/api/search",
        data=image_payload,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Origin": "http://127.0.0.1:8765"
        }
    )
    with urllib.request.urlopen(image_request, timeout=10) as response:
        image_data = json.loads(response.read().decode("utf-8"))
    image_results = image_data.get("results", [])
    if not any(item.get("source") == "first_party_index" and item.get("media", {}).get("mime_verified") is True for item in image_results):
        raise RuntimeError("first-party Images search did not return a MIME-verified indexed asset")
    print("PASS: first-party Images search returned a MIME-verified synthetic indexed asset.")
    category_cases = [
        ("news", "private search architecture", "/private-search"),
        ("videos", "video discovery metadata", "/video-metadata"),
        ("files", "search index benchmark", "/index-benchmark"),
        ("forums", "polite forum crawling", "/forum-policy"),
    ]
    for category, query, expected_path in category_cases:
        category_payload = json.dumps({"query": query, "include_external": False, "category": category}).encode("utf-8")
        category_request = urllib.request.Request(
            "http://127.0.0.1:8765/api/search", data=category_payload, method="POST",
            headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:8765"}
        )
        with urllib.request.urlopen(category_request, timeout=10) as response:
            category_data = json.loads(response.read().decode("utf-8"))
        if not any(item.get("url", "").endswith(expected_path) for item in category_data.get("results", [])):
            raise RuntimeError("first-party " + category + " category failed its synthetic source-type/content-type filter")
    print("PASS: first-party News, Video, Documents and Forums category filters returned expected indexed records.")
    external_payload = json.dumps({
        "query": "privacy search",
        "include_external": True,
        "category": "general"
    }).encode("utf-8")
    external_request = urllib.request.Request(
        "http://127.0.0.1:8765/api/search",
        data=external_payload,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Origin": "http://127.0.0.1:8765"
        }
    )
    with urllib.request.urlopen(external_request, timeout=15) as response:
        external_data = json.loads(response.read().decode("utf-8"))
    if external_data.get("external_queries_enabled") is not True:
        raise RuntimeError("explicit external opt-in was not propagated")
    if not any(item.get("provider") == "searxng" and item.get("status") == "ok" for item in external_data.get("provider_status", [])):
        raise RuntimeError("SearXNG did not return a valid JSON search response after explicit opt-in")
    print("PASS: live loopback API returned first-party results; external forwarding stayed off by default and SearXNG was invoked only after explicit opt-in.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
