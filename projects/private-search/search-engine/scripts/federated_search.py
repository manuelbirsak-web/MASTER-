#!/usr/bin/env python3
"""Federate a local SearXNG instance and first-party OpenSearch index.

Queries are sent only to configured endpoints. No query history is persisted,
and provider failures are returned as partial-result metadata.
"""
from __future__ import annotations

import argparse
import ipaddress
import json
import os
import re
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any


TRACKING_PARAMS = {"fbclid", "gclid", "dclid", "mc_cid", "mc_eid"}
ALLOWED_SCHEMES = {"http", "https"}


def safe_http_url(value: Any, *, https_only: bool = False) -> bool:
    """Accept absolute HTTP(S) URLs without userinfo or malformed ports."""
    if not isinstance(value, str) or not value:
        return False
    if any(char.isspace() or ord(char) < 32 or ord(char) == 127 or char == "\\" for char in value):
        return False
    try:
        parsed = urllib.parse.urlsplit(value)
        if parsed.scheme not in ({"https"} if https_only else ALLOWED_SCHEMES):
            return False
        if not parsed.hostname or parsed.username is not None or parsed.password is not None:
            return False
        if any(ord(char) < 32 for char in value):
            return False
        _ = parsed.port
        return True
    except ValueError:
        return False


def validate_search_filters(filters: dict | None) -> dict:
    if filters is None:
        filters = {}
    if not isinstance(filters, dict):
        raise ValueError("filters must be an object")
    if set(filters) - {"provider", "time_range", "language", "domain"}:
        raise ValueError("unsupported search filter")
    provider = filters.get("provider", "all")
    time_range = filters.get("time_range", "any")
    language = filters.get("language", "")
    domain = filters.get("domain", "")
    if not isinstance(provider, str) or provider not in {"all", "first_party_index", "external_provider"}:
        raise ValueError("invalid provider filter")
    if not isinstance(time_range, str) or time_range not in {"any", "day", "week", "month", "year"}:
        raise ValueError("invalid time range filter")
    if not isinstance(language, str) or (language and not re.fullmatch(r"[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})?", language)):
        raise ValueError("language must be a valid language tag")
    domain_pattern = r"(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*"
    if not isinstance(domain, str) or (domain and not re.fullmatch(domain_pattern, domain)):
        raise ValueError("domain must be a hostname without scheme or path")
    return {"provider": provider, "time_range": time_range, "language": language.lower(), "domain": domain.lower().rstrip(".")}

def _require_object(value: Any, label: str) -> dict:
    if not isinstance(value, dict):
        raise ValueError(f"{label} response must be a JSON object")
    return value


def validate_endpoint(value: str, allow_remote: bool = False) -> str:
    parsed = urllib.parse.urlsplit(value)
    if parsed.scheme not in ALLOWED_SCHEMES or not parsed.hostname:
        raise ValueError("endpoint must be an absolute http(s) URL")
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError("endpoint cannot contain credentials, query or fragment")
    try:
        port = parsed.port
    except ValueError as exc:
        raise ValueError("endpoint port is invalid") from exc
    if port not in (None, 80, 443, 8080, 9200, 8983):
        raise ValueError("endpoint port is not allowlisted")
    host = parsed.hostname.lower()
    if host not in {"127.0.0.1", "localhost", "::1"}:
        if not allow_remote:
            raise ValueError("remote endpoints are disabled by default")
        try:
            addresses = socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)
        except socket.gaierror as exc:
            raise ValueError("remote endpoint host cannot be resolved") from exc
        if not addresses or any(not ipaddress.ip_address(item[4][0].split("%", 1)[0]).is_global for item in addresses):
            raise ValueError("remote endpoint must resolve exclusively to public IP addresses")
    return value.rstrip("/")


def canonical_key(url: str) -> str:
    parsed = urllib.parse.urlsplit(url.strip())
    if parsed.scheme not in ALLOWED_SCHEMES or not parsed.hostname:
        return url.strip()
    host = parsed.hostname.lower().rstrip(".")
    try:
        port = parsed.port
    except ValueError:
        return url.strip()
    netloc = host if port in (None, 80 if parsed.scheme == "http" else 443) else f"{host}:{port}"
    pairs = urllib.parse.parse_qsl(parsed.query, keep_blank_values=True)
    query = urllib.parse.urlencode([(k, v) for k, v in pairs if k.lower() not in TRACKING_PARAMS])
    path = parsed.path or "/"
    return urllib.parse.urlunsplit((parsed.scheme.lower(), netloc, path, query, ""))


def _http_json(url: str, method: str, payload: dict | None, timeout: float) -> dict:
    is_form = bool(payload and payload.get("_form"))
    form_payload = {key: value for key, value in (payload or {}).items() if key != "_form"}
    body = None if payload is None else urllib.parse.urlencode(form_payload).encode("utf-8") if method == "POST" and is_form else json.dumps(payload).encode("utf-8")
    headers = {"Accept": "application/json"}
    if body is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded" if is_form else "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as response:
        raw = response.read(10 * 1024 * 1024 + 1)
        if len(raw) > 10 * 1024 * 1024:
            raise ValueError("provider response exceeds 10 MiB")
        return _require_object(json.loads(raw.decode("utf-8")), "provider")


def search_searxng(base_url: str, query: str, limit: int, timeout: float, category: str = "general", filters: dict | None = None) -> list[dict]:
    filters = validate_search_filters(filters)
    provider_category = "social media" if category == "forums" else category
    provider_query = ("site:" + filters["domain"] + " " + query) if filters["domain"] else query
    form = {"q": provider_query, "format": "json", "categories": provider_category, "_form": "1"}
    if filters["time_range"] != "any": form["time_range"] = filters["time_range"]
    if filters["language"]: form["language"] = filters["language"]
    data = _http_json(base_url + "/search", "POST", form, timeout)
    raw_results = data.get("results", [])
    if not isinstance(raw_results, list):
        raise ValueError("SearXNG results must be a JSON array")
    results = []
    for item in raw_results[:limit]:
        if not isinstance(item, dict):
            continue
        page_url = item.get("url")
        result_url = item.get("img_src") if category == "images" else page_url
        if not safe_http_url(result_url, https_only=(category == "images")):
            continue
        if category == "images" and not safe_http_url(page_url):
            page_url = None
        result = {
            "title": str(item.get("title") or "")[:500],
            "url": result_url,
            "canonical_key": canonical_key(result_url),
            "snippet": str(item.get("content") or "")[:2000],
            "source": "external_provider",
            "provider": str(item.get("engine") or "searxng"),
            "content_type": "image" if category == "images" else str(item.get("category") or "general"),
            "published_at": item.get("publishedDate")
        }
        if category == "images":
            result["source_page"] = page_url
            result["media"] = {"verification_status": "UNVERIFIED_EXTERNAL_PREVIEW",
                               "mime_verified": False, "original_asset_status": "NOT_ASSERTED"}
        results.append(result)
    return results


def search_opensearch(base_url: str, index: str, query: str, limit: int, timeout: float,
                      category: str = "general", filters: dict | None = None) -> list[dict]:
    filters = validate_search_filters(filters)
    url = base_url + "/" + urllib.parse.quote(index) + "/_search"
    if category == "images":
        payload = {
            "size": limit,
            "query": {"bool": {
                "filter": [{"nested": {"path": "media_candidates",
                    "query": {"term": {"media_candidates.mime_verified": True}},
                    "inner_hits": {"size": 5}}}],
                "should": [
                    {"multi_match": {"query": query, "fields": ["title^3", "body"]}},
                    {"nested": {"path": "media_candidates",
                        "query": {"bool": {"must": [
                            {"term": {"media_candidates.mime_verified": True}},
                            {"match": {"media_candidates.alt": query}}
                        ]}}}}
                ],
                "minimum_should_match": 1
            }}
        }
    else:
        payload = {"size": limit, "query": {"bool": {"must": [{"multi_match": {"query": query, "fields": ["title^3", "body"]}}]}}}
        if category == "files":
            payload["query"]["bool"]["filter"] = [{"term": {"content_type": "application/pdf"}}]
        elif category in {"videos", "news", "forums"}:
            source_type = "forum" if category == "forums" else category[:-1] if category == "videos" else "news"
            payload["query"]["bool"]["filter"] = [{"term": {"source_type": source_type}}]
    query_bool = payload["query"].get("bool")
    if query_bool is None:
        payload["query"] = {"bool": {"must": [payload["query"]]}}
        query_bool = payload["query"]["bool"]
    query_bool.setdefault("filter", [])
    if filters["time_range"] != "any":
        ranges = {"day": "now-1d", "week": "now-7d", "month": "now-30d", "year": "now-365d"}
        query_bool["filter"].append({"range": {"fetched_at": {"gte": ranges[filters["time_range"]]}}})
    if filters["language"]:
        query_bool["filter"].append({"term": {"language": filters["language"]}})
    if filters["domain"]:
        domain = filters["domain"]
        query_bool["filter"].append({"bool": {"should": [
            {"wildcard": {"url": {"value": "https://" + domain + "/*"}}},
            {"wildcard": {"url": {"value": "https://*." + domain + "/*"}}},
            {"wildcard": {"canonical_url": {"value": "https://" + domain + "/*"}}},
            {"wildcard": {"canonical_url": {"value": "https://*." + domain + "/*"}}}
        ], "minimum_should_match": 1}})
    data = _http_json(url, "POST", payload, timeout)
    hits_obj = data.get("hits")
    if not isinstance(hits_obj, dict) or not isinstance(hits_obj.get("hits", []), list):
        raise ValueError("OpenSearch hits response has an invalid shape")
    results = []
    for hit in hits_obj.get("hits", [])[:limit]:
        if not isinstance(hit, dict):
            continue
        source = hit.get("_source", {})
        if not isinstance(source, dict):
            continue
        original_url = source.get("url")
        if not safe_http_url(original_url):
            continue
        canonical_url = source.get("canonical_url") or original_url
        if not safe_http_url(canonical_url):
            canonical_url = original_url
        if category == "images":
            inner_hits = hit.get("inner_hits", {}).get("media_candidates", {}).get("hits", {}).get("hits", [])
            if not isinstance(inner_hits, list):
                continue
            for media_hit in inner_hits:
                if not isinstance(media_hit, dict):
                    continue
                media = media_hit.get("_source", {})
                if not isinstance(media, dict) or not media.get("mime_verified") or not safe_http_url(media.get("url"), https_only=True):
                    continue
                results.append({
                    "title": str(source.get("title") or "")[:500],
                    "url": media["url"],
                    "canonical_url": canonical_url,
                    "canonical_key": canonical_key(media["url"]),
                    "source_page": original_url,
                    "snippet": str(media.get("alt") or source.get("body") or "")[:2000],
                    "source": "first_party_index",
                    "provider": str(source.get("source_id") or "private-search-index"),
                    "content_type": str(media.get("verified_content_type") or "image"),
                    "media": {
                        "width": media.get("width"),
                        "height": media.get("height"),
                        "byte_size": media.get("byte_size"),
                        "mime_verified": True,
                        "dimensions_verified": bool(media.get("dimensions_verified")),
                        "largest_verified_candidate_on_page": bool(media.get("largest_verified_candidate_on_page")),
                        "original_asset_status": media.get("original_asset_status", "NOT_ASSERTED")
                    }
                })
        else:
            results.append({
                "title": str(source.get("title") or "")[:500],
                "url": original_url,
                "canonical_url": canonical_url,
                "canonical_key": canonical_key(canonical_url),
                "snippet": str(source.get("body") or "")[:2000],
                "source": "first_party_index",
                "provider": str(source.get("source_id") or "private-search-index"),
                "content_type": str(source.get("content_type") or "web"),
                "published_at": source.get("fetched_at")
            })
    return results


def merge_results(groups: list[list[dict]], limit: int) -> list[dict]:
    """Deduplicate with reciprocal-rank fusion while retaining every provider's provenance."""
    if limit <= 0:
        return []
    fused: dict[str, dict] = {}
    for group in groups:
        for rank, item in enumerate(group, start=1):
            key = item.get("canonical_key") or canonical_key(item.get("canonical_url") or item.get("url", ""))
            if not key:
                continue
            source_record = {
                "source": item.get("source", "unknown"),
                "provider": item.get("provider", "unknown"),
                "url": item.get("url"),
                "canonical_url": item.get("canonical_url"),
            }
            if key not in fused:
                fused[key] = dict(item)
                fused[key]["canonical_key"] = key
                fused[key]["provenance_sources"] = []
                fused[key]["fusion_score"] = 0.0
            entry = fused[key]
            if source_record not in entry["provenance_sources"]:
                entry["provenance_sources"].append(source_record)
            entry["fusion_score"] += 1.0 / (60 + rank)
    ordered = sorted(fused.values(), key=lambda item: (-item["fusion_score"], item["canonical_key"]))
    return ordered[:limit]

def federated_search(query: str, searxng_url: str, opensearch_url: str, index: str,
                     limit: int = 20, timeout: float = 5.0, allow_remote: bool = False,
                     include_external: bool = False, category: str = "general", filters: dict | None = None) -> dict:
    query = re.sub(r"\s+", " ", query).strip()
    if not query or len(query) > 500:
        raise ValueError("query must contain 1–500 characters")
    if category not in {"general", "images", "videos", "news", "files", "forums"}:
        raise ValueError("unsupported search category")
    filters = validate_search_filters(filters)
    if filters["provider"] == "external_provider" and not include_external:
        raise ValueError("external provider filter requires explicit external-search opt-in")
    opensearch_url = validate_endpoint(opensearch_url, allow_remote)
    external_enabled = include_external and filters["provider"] in {"all", "external_provider"}
    providers = []
    if filters["provider"] in {"all", "first_party_index"}:
        providers.append(("opensearch", lambda: search_opensearch(opensearch_url, index, query, limit, timeout, category, filters)))
    if external_enabled:
        searxng_url = validate_endpoint(searxng_url, allow_remote)
        providers.insert(0, ("searxng", lambda: search_searxng(searxng_url, query, limit, timeout, category, filters)))
    provider_groups = []
    provider_status = []
    for name, fn in providers:
        started = time.perf_counter()
        try:
            results = fn()
            provider_groups.append(results)
            provider_status.append({"provider": name, "status": "ok", "result_count": len(results),
                                    "latency_ms": round((time.perf_counter() - started) * 1000, 2)})
        except (urllib.error.URLError, TimeoutError, ValueError, OSError, UnicodeDecodeError) as exc:
            provider_status.append({"provider": name, "status": "unavailable",
                                    "error_type": type(exc).__name__,
                                    "latency_ms": round((time.perf_counter() - started) * 1000, 2)})
    results = merge_results(provider_groups, limit)
    return {"results": results, "provider_status": provider_status,
            "partial": any(p["status"] != "ok" for p in provider_status),
            "query_retention": "disabled",
            "external_queries_enabled": external_enabled,
            "result_count": len(results)}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query")
    parser.add_argument("--searxng", default=os.getenv("SEARXNG_URL", "http://127.0.0.1:8080"))
    parser.add_argument("--opensearch", default=os.getenv("OPENSEARCH_URL", "http://127.0.0.1:9200"))
    parser.add_argument("--index", default="private-search-content")
    parser.add_argument("--limit", type=int, default=20)
    parser.add_argument("--timeout", type=float, default=5.0)
    parser.add_argument("--allow-remote-endpoints", action="store_true")
    parser.add_argument("--include-external", action="store_true",
                        help="Explicitly send the query to external search providers through SearXNG.")
    parser.add_argument("--category", choices=("general", "images", "videos", "news", "files", "forums"), default="general")
    args = parser.parse_args()
    if not 1 <= args.limit <= 100 or args.timeout <= 0:
        parser.error("--limit must be 1–100 and --timeout must be positive")
    try:
        response = federated_search(args.query, args.searxng, args.opensearch, args.index,
                                    args.limit, args.timeout, args.allow_remote_endpoints,
                                    args.include_external, args.category)
    except ValueError as exc:
        parser.error(str(exc))
    print(json.dumps(response, ensure_ascii=False, indent=2))
    return 0 if response["result_count"] else 2


if __name__ == "__main__":
    sys.exit(main())
