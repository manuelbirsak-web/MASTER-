#!/usr/bin/env python3
"""Exercise the live loopback search API against the synthetic first-party index."""
from __future__ import annotations

import json
import urllib.request


def main() -> int:
    payload = json.dumps({
        "query": "privacy search",
        "include_external": False,
        "category": "general"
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
    if not any(item.get("source") == "first_party_index" for item in data["results"]):
        raise RuntimeError("no first-party index results were returned")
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
