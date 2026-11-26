#!/usr/bin/env python3
"""Bounded client for a local Apache Tika Server; never fetches remote URLs."""
from __future__ import annotations

import ipaddress
import urllib.parse
import urllib.request


MAX_INPUT_BYTES = 20 * 1024 * 1024
MAX_OUTPUT_BYTES = 2 * 1024 * 1024


def validate_tika_url(value: str) -> str:
    parsed = urllib.parse.urlsplit(value)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("Tika endpoint must be an absolute http(s) URL")
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError("Tika endpoint cannot contain credentials, query or fragment")
    if parsed.hostname not in {"127.0.0.1", "localhost", "::1"}:
        raise ValueError("Tika endpoint must be loopback-only")
    return value.rstrip("/")


def parse_bytes(data: bytes, content_type: str, tika_url: str, timeout: float = 15.0) -> str:
    if not data or len(data) > MAX_INPUT_BYTES:
        raise ValueError("document must be non-empty and no larger than 20 MiB")
    endpoint = validate_tika_url(tika_url) + "/tika"
    request = urllib.request.Request(
        endpoint,
        data=data,
        headers={"Content-Type": content_type, "Accept": "text/plain"},
        method="PUT",
    )
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(request, timeout=timeout) as response:
        if response.status != 200:
            raise ValueError(f"Tika returned HTTP {response.status}")
        result = response.read(MAX_OUTPUT_BYTES + 1)
        if len(result) > MAX_OUTPUT_BYTES:
            raise ValueError("Tika output exceeds 2 MiB")
        return result.decode("utf-8", errors="replace").strip()
