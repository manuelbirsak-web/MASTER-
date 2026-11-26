#!/usr/bin/env python3
"""Local-only HTTP server for the PRIVATE SEARCH browser UI."""
from __future__ import annotations

import argparse
import ipaddress
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from federated_search import federated_search


ROOT = Path(__file__).resolve().parents[1]
WEB_ROOT = ROOT / "web"
MAX_BODY = 4096
MIME = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8"}


def validate_bind_host(host: str) -> str:
    if host == "localhost":
        return host
    try:
        if ipaddress.ip_address(host).is_loopback:
            return host
    except ValueError:
        pass
    raise ValueError("search UI may bind only to a loopback address")




def validate_host_header(value: str, expected_port: int) -> tuple[str, int]:
    """Parse a Host header and require an exact loopback host and bound port."""
    try:
        parsed = urlsplit("//" + value)
        hostname = (parsed.hostname or "").lower()
        port = parsed.port
    except ValueError as exc:
        raise ValueError("invalid Host header") from exc
    if (not hostname or parsed.username or parsed.password or parsed.path or parsed.query
            or parsed.fragment or hostname not in {"127.0.0.1", "localhost", "::1"}
            or port != expected_port):
        raise ValueError("Host header must match the loopback listener")
    return hostname, port


def validate_origin_header(origin: str, expected_host: str, expected_port: int) -> bool:
    """Accept only the exact same-origin HTTP origin for this local listener."""
    try:
        parsed = urlsplit(origin)
        if (parsed.scheme != "http" or not parsed.hostname or parsed.username or parsed.password
                or parsed.path or parsed.query or parsed.fragment):
            return False
        port = parsed.port or 80
        return parsed.hostname.lower() == expected_host.lower() and port == expected_port
    except ValueError:
        return False


def parse_payload(raw: bytes) -> tuple[str, bool, str, dict]:
    if not raw or len(raw) > MAX_BODY:
        raise ValueError("request body must be between 1 byte and 4 KiB")
    payload = json.loads(raw.decode("utf-8"))
    if not isinstance(payload, dict):
        raise ValueError("JSON request body must be an object")
    query = payload.get("query")
    include_external = payload.get("include_external", False)
    if not isinstance(query, str) or not query.strip() or len(query.strip()) > 500:
        raise ValueError("query must contain 1–500 characters")
    if not isinstance(include_external, bool):
        raise ValueError("include_external must be a boolean")
    category = payload.get("category", "general")
    if not isinstance(category, str) or category not in {"general", "images", "videos", "news", "files", "forums"}:
        raise ValueError("unsupported search category")
    filters = payload.get("filters", {})
    if not isinstance(filters, dict):
        raise ValueError("filters must be an object")
    allowed_filters = {"provider", "time_range", "language", "domain"}
    if set(filters) - allowed_filters:
        raise ValueError("unsupported search filter")
    return query.strip(), include_external, category, filters


class SearchHandler(BaseHTTPRequestHandler):
    server_version = "PrivateSearch/0.1"
    sys_version = ""

    def log_message(self, fmt, *args):
        # Never write request bodies or query values to server logs.
        return

    def _headers(self, content_type: str, length: int):
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(length))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' https: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")

    def _send(self, status: int, body: bytes, content_type: str):
        self.send_response(status)
        self._headers(content_type, len(body))
        self.end_headers()
        self.wfile.write(body)

    def _valid_host_and_origin(self, require_origin: bool = False) -> bool:
        try:
            host, _ = validate_host_header(self.headers.get("Host", ""), self.server.server_port)
        except ValueError:
            return False
        origin = self.headers.get("Origin")
        if not origin:
            return not require_origin
        return validate_origin_header(origin, host, self.server.server_port)

    def do_GET(self):
        if not self._valid_host_and_origin():
            self._send(403, b'{"error":"invalid host"}', "application/json")
            return
        assets = {"/": "index.html", "/styles.css": "styles.css", "/app.js": "app.js"}
        name = assets.get(self.path)
        if not name:
            self._send(404, b"Not found", "text/plain; charset=utf-8")
            return
        path = WEB_ROOT / name
        body = path.read_bytes()
        self._send(200, body, MIME[path.suffix])

    def do_POST(self):
        if self.path != "/api/search" or not self._valid_host_and_origin(require_origin=True):
            self._send(403, b'{"error":"request not allowed"}', "application/json")
            return
        if self.headers.get_content_type() != "application/json":
            self._send(415, b'{"error":"application/json required"}', "application/json")
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 1 or length > MAX_BODY:
                raise ValueError("request body must be between 1 byte and 4 KiB")
            query, include_external, category, filters = parse_payload(self.rfile.read(length))
            result = federated_search(
                query,
                os.getenv("SEARXNG_URL", "http://127.0.0.1:8080"),
                os.getenv("OPENSEARCH_URL", "http://127.0.0.1:9200"),
                os.getenv("OPENSEARCH_INDEX", "private-search-content"),
                limit=30,
                timeout=5.0,
                include_external=include_external,
                category=category,
                filters=filters,
            )
            body = json.dumps(result, ensure_ascii=False).encode("utf-8")
            self._send(200, body, "application/json; charset=utf-8")
        except (ValueError, UnicodeDecodeError, json.JSONDecodeError) as exc:
            body = json.dumps({"error": str(exc)}).encode("utf-8")
            self._send(400, body, "application/json; charset=utf-8")
        except Exception as exc:
            # Do not expose endpoint details, exception messages or secrets.
            body = json.dumps({"error": f"search unavailable ({type(exc).__name__})"}).encode("utf-8")
            self._send(503, body, "application/json; charset=utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    try:
        host = validate_bind_host(args.host)
    except ValueError as exc:
        parser.error(str(exc))
    if not 1024 <= args.port <= 65535:
        parser.error("--port must be between 1024 and 65535")
    server = HTTPServer((host, args.port), SearchHandler)
    print(f"PRIVATE SEARCH local UI: http://{host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
