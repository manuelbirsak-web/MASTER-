#!/usr/bin/env python3
"""Policy-gated, sequential HTTP crawler for explicitly approved public sources.

This is a controlled prototype, not a general-purpose open-web crawler.
Only reviewed, approved domains in the source registry are eligible. Robots rules
are enforced, redirects are revalidated, and response sizes/types are bounded.
For production, enforce network egress restrictions outside this process too.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import http.client
import ipaddress
import json
import re
import socket
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.robotparser
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

from tika_client import parse_bytes, validate_tika_url


USER_AGENT = "PrivateSearchResearchBot/0.1"
DEFAULT_MAX_BYTES = 2 * 1024 * 1024
DEFAULT_DELAY = 2.0
ALLOWED_TYPES = {"text/html", "text/plain", "application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp"}


class CrawlError(Exception):
    pass


def is_public_host(host: str) -> bool:
    """Reject IP literals and DNS names resolving to any non-global address."""
    try:
        ip = ipaddress.ip_address(host.strip("[]"))
        return ip.is_global
    except ValueError:
        pass
    try:
        records = socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)
    except socket.gaierror:
        return False
    if not records:
        return False
    for record in records:
        try:
            address = ipaddress.ip_address(record[4][0].split("%", 1)[0])
        except ValueError:
            return False
        if not address.is_global:
            return False
    return True


def validate_content_length(value: str | None, max_bytes: int) -> None:
    """Reject malformed, negative or oversized Content-Length values."""
    if value is None:
        return
    try:
        declared_size = int(value)
    except (TypeError, ValueError) as exc:
        raise CrawlError("invalid Content-Length header") from exc
    if declared_size < 0:
        raise CrawlError("invalid Content-Length header")
    if declared_size > max_bytes:
        raise CrawlError("declared response exceeds size limit")

def validate_url(url: str, allowed_domains: set[str]) -> str:
    if not isinstance(url, str) or not url or any(ch.isspace() or ord(ch) < 32 or ord(ch) == 127 or ch == "\\" for ch in url):
        raise CrawlError("URL contains whitespace, control characters or backslashes")
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme != "https":
        raise CrawlError("only HTTPS source URLs are allowed")
    if not parsed.hostname or parsed.username or parsed.password:
        raise CrawlError("URL host missing or userinfo present")
    host = parsed.hostname.lower().rstrip(".")
    if host not in allowed_domains:
        raise CrawlError("host is not an exact match in the explicit source allowlist")
    if not is_public_host(host):
        raise CrawlError("host does not resolve exclusively to public IP addresses")
    try:
        port = parsed.port
    except ValueError as exc:
        raise CrawlError("invalid URL port") from exc
    if port not in (None, 443):
        raise CrawlError("non-standard ports are not allowed")
    return urllib.parse.urlunsplit((parsed.scheme, parsed.netloc, parsed.path or "/", parsed.query, ""))


class PublicAddressHTTPSConnection(http.client.HTTPSConnection):
    """Connect to a DNS-resolved public IP while retaining TLS hostname verification."""

    def connect(self):
        if self._tunnel_host:
            raise OSError("HTTPS proxy tunnels are not supported by the pinned transport")
        try:
            records = socket.getaddrinfo(self.host, self.port, type=socket.SOCK_STREAM)
        except OSError as exc:
            raise OSError("DNS resolution failed") from exc
        if not records:
            raise OSError("DNS returned no addresses")
        targets = []
        for family, socktype, proto, _canonname, sockaddr in records:
            try:
                address = ipaddress.ip_address(sockaddr[0].split("%", 1)[0])
            except ValueError as exc:
                raise OSError("DNS returned an invalid address") from exc
            if not address.is_global:
                raise OSError("DNS returned a non-public address; connection blocked")
            target = (family, socktype, proto, sockaddr)
            if target not in targets:
                targets.append(target)
        last_error = None
        for family, socktype, proto, sockaddr in targets:
            raw = socket.socket(family, socktype, proto)
            try:
                raw.settimeout(self.timeout)
                if self.source_address:
                    raw.bind(self.source_address)
                raw.connect(sockaddr)
                self.sock = self._context.wrap_socket(raw, server_hostname=self.host)
                return
            except OSError as exc:
                last_error = exc
                raw.close()
        raise OSError("could not connect to any validated public address") from last_error


class PinnedHTTPSHandler(urllib.request.HTTPSHandler):
    """urllib handler that uses the DNS-pinned HTTPS connection above."""

    def https_open(self, req):
        return self.do_open(
            PublicAddressHTTPSConnection, req,
            context=self._context, check_hostname=self._check_hostname
        )

class SafeRedirectHandler(urllib.request.HTTPRedirectHandler):
    def __init__(self, allowed_domains: set[str], host_delay):
        super().__init__()
        self.allowed_domains = allowed_domains
        self.host_delay = host_delay

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        validated = validate_url(newurl, self.allowed_domains)
        redirect_host = urllib.parse.urlsplit(validated).hostname or ""
        self.host_delay(redirect_host)
        return super().redirect_request(req, fp, code, msg, headers, validated)


class TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.title_parts: list[str] = []
        self.in_title = False
        self.canonical_href: str | None = None
        self.language: str | None = None
        self.media_candidates: list[dict] = []
        self._media_seen: set[str] = set()
        self.skip_depth = 0

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        attr_map = dict(attrs)
        if tag == "title":
            self.in_title = True
        if tag == "html" and attr_map.get("lang"):
            self.language = attr_map.get("lang", "").strip().lower()[:16]
        if tag == "link" and "canonical" in attr_map.get("rel", "").lower().split():
            self.canonical_href = attr_map.get("href")
        if tag == "meta":
            meta_name = (attr_map.get("property") or attr_map.get("name") or "").lower()
            if meta_name in {"og:image", "og:image:url", "twitter:image", "twitter:image:src"}:
                self._add_media(attr_map.get("content"), "social_preview")
        if tag == "img":
            self._add_media(attr_map.get("src"), "img_src",
                            attr_map.get("width"), attr_map.get("height"), attr_map.get("alt"))
            for candidate in self._parse_srcset(attr_map.get("srcset", "")):
                self._add_media(candidate["url"], "img_srcset",
                                candidate.get("width"), None, attr_map.get("alt"))
        if tag in {"script", "style", "noscript", "svg"}:
            self.skip_depth += 1

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag == "title":
            self.in_title = False
        if tag in {"script", "style", "noscript", "svg"} and self.skip_depth:
            self.skip_depth -= 1
        elif tag in {"p", "div", "br", "li", "h1", "h2", "h3"}:
            self.parts.append(" ")

    def handle_data(self, data):
        if self.in_title and not self.skip_depth:
            self.title_parts.append(data)
        if not self.skip_depth:
            self.parts.append(data)

    def _add_media(self, value, source, width=None, height=None, alt=None):
        if not value:
            return
        candidate = value.strip()
        if not candidate or candidate.startswith("data:"):
            return
        if candidate not in self._media_seen:
            self._media_seen.add(candidate)
            self.media_candidates.append({
                "url": candidate,
                "source": source,
                "declared_width": width,
                "declared_height": height,
                "alt": (alt or "")[:300],
                "verification_status": "UNVERIFIED",
                "classification": "preview_or_candidate"
            })

    @staticmethod
    def _parse_srcset(value):
        candidates = []
        for part in value.split(","):
            bits = part.strip().split()
            if not bits:
                continue
            descriptor = bits[1] if len(bits) > 1 else ""
            width = None
            if descriptor.endswith("w"):
                width = descriptor[:-1]
            candidates.append({"url": bits[0], "width": width})
        return candidates

    def text(self) -> str:
        return re.sub(r"\s+", " ", " ".join(self.parts)).strip()

    def title(self) -> str:
        return re.sub(r"\s+", " ", " ".join(self.title_parts)).strip()


def sniff_image_type(data: bytes) -> str | None:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def image_dimensions(data: bytes, content_type: str) -> tuple[int | None, int | None]:
    if content_type == "image/png" and len(data) >= 24 and data[12:16] == b"IHDR":
        return int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
    if content_type == "image/gif" and len(data) >= 10:
        return int.from_bytes(data[6:8], "little"), int.from_bytes(data[8:10], "little")
    if content_type == "image/jpeg":
        offset = 2
        while offset + 4 <= len(data):
            if data[offset] != 0xFF:
                offset += 1
                continue
            while offset < len(data) and data[offset] == 0xFF:
                offset += 1
            if offset >= len(data):
                break
            marker = data[offset]
            offset += 1
            if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7:
                continue
            if offset + 2 > len(data):
                break
            segment_length = int.from_bytes(data[offset:offset + 2], "big")
            if segment_length < 2 or offset + segment_length > len(data):
                break
            if marker in {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}:
                if segment_length < 7:
                    break
                height = int.from_bytes(data[offset + 3:offset + 5], "big")
                width = int.from_bytes(data[offset + 5:offset + 7], "big")
                return width, height
            offset += segment_length
    if content_type == "image/webp" and len(data) >= 30:
        chunk = data[12:16]
        if chunk == b"VP8X":
            width = 1 + int.from_bytes(data[24:27], "little")
            height = 1 + int.from_bytes(data[27:30], "little")
            return width, height
        if chunk == b"VP8 " and len(data) >= 30 and data[23:26] == b"\x9d\x01\x2a":
            width = int.from_bytes(data[26:28], "little") & 0x3FFF
            height = int.from_bytes(data[28:30], "little") & 0x3FFF
            return width, height
        if chunk == b"VP8L" and len(data) >= 25 and data[20] == 0x2F:
            b1, b2, b3, b4 = data[21:25]
            width = 1 + (((b2 & 0x3F) << 8) | b1)
            height = 1 + (((b4 & 0x0F) << 10) | (b3 << 2) | ((b2 & 0xC0) >> 6))
            return width, height
    return None, None


def normalize_media_candidates(candidates: list[dict], base_url: str) -> list[dict]:
    normalized = []
    for item in candidates:
        candidate_url = urllib.parse.urljoin(base_url, item.get("url", ""))
        parsed = urllib.parse.urlsplit(candidate_url)
        if parsed.scheme == "https" and parsed.hostname and not parsed.username and not parsed.password:
            normalized_item = dict(item)
            normalized_item["url"] = candidate_url
            normalized.append(normalized_item)
    return normalized


def load_approved_domains(registry_path: str) -> set[str]:
    domains = set()
    with Path(registry_path).open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row.get("permission_status", "").strip().lower() != "approved":
                continue
            required_policy_fields = ("reviewed_at", "terms_url", "robots_url", "opt_out_contact")
            if any(not row.get(field, "").strip() for field in required_policy_fields):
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
            domains.add(domain)
    return domains


class PoliteCrawler:
    def __init__(self, domains: set[str], delay: float, max_bytes: int, timeout: float,
                 contact: str, tika_url: str | None = None):
        if "@" not in contact and not contact.startswith("https://"):
            raise ValueError("crawler contact must be an email address or HTTPS URL")
        self.user_agent = f"{USER_AGENT} (+{contact})"
        self.domains = domains
        self.delay = delay
        self.max_bytes = max_bytes
        self.timeout = timeout
        self.tika_url = validate_tika_url(tika_url) if tika_url else None
        self.last_request: dict[str, float] = {}
        self.robots: dict[str, urllib.robotparser.RobotFileParser] = {}
        self.opener = urllib.request.build_opener(
            urllib.request.ProxyHandler({}),
            PinnedHTTPSHandler(context=ssl.create_default_context()),
            SafeRedirectHandler(domains, self._host_delay),
        )

    def _host_delay(self, host: str):
        now = time.monotonic()
        wait = self.delay - (now - self.last_request.get(host, 0.0))
        if wait > 0:
            time.sleep(wait)
        self.last_request[host] = time.monotonic()

    def _fetch(self, url: str) -> tuple[bytes, str, str, int]:
        url = validate_url(url, self.domains)
        host = urllib.parse.urlsplit(url).hostname or ""
        self._host_delay(host)
        request = urllib.request.Request(url, headers={
            "User-Agent": self.user_agent,
            "Accept": "text/html,text/plain,application/pdf;q=0.8",
            "Accept-Encoding": "identity",
        })
        try:
            with self.opener.open(request, timeout=self.timeout) as response:
                final_url = validate_url(response.geturl(), self.domains)
                status = response.status
                content_type = response.headers.get_content_type().lower()
                if content_type not in ALLOWED_TYPES:
                    raise CrawlError("content type is not allowlisted")
                validate_content_length(response.headers.get("Content-Length"), self.max_bytes)
                body = response.read(self.max_bytes + 1)
                if len(body) > self.max_bytes:
                    raise CrawlError("response exceeds size limit")
                return body, content_type, final_url, status
        except urllib.error.HTTPError as exc:
            raise CrawlError(f"HTTP status {exc.code}") from exc
        except urllib.error.URLError as exc:
            raise CrawlError(f"network error: {type(exc.reason).__name__}") from exc

    def _robots_for(self, url: str) -> urllib.robotparser.RobotFileParser:
        parsed = urllib.parse.urlsplit(url)
        origin = f"{parsed.scheme}://{parsed.netloc}"
        if origin not in self.robots:
            robots_url = origin + "/robots.txt"
            parser = urllib.robotparser.RobotFileParser()
            parser.set_url(robots_url)
            try:
                body, content_type, final_url, _ = self._fetch(robots_url)
                if content_type not in {"text/plain", "text/html"}:
                    raise CrawlError("robots response has invalid type")
                parser.parse(body.decode("utf-8", errors="replace").splitlines())
            except CrawlError:
                # Fail closed: if robots cannot be retrieved, do not crawl this origin.
                parser.parse(["User-agent: *", "Disallow: /"])
            self.robots[origin] = parser
        return self.robots[origin]

    def probe_media(self, url: str) -> dict:
        url = validate_url(url, self.domains)
        robots = self._robots_for(url)
        if not robots.can_fetch(self.user_agent, url):
            return {"url": url, "status": "SKIPPED_ROBOTS"}
        body, content_type, final_url, status = self._fetch(url)
        if not content_type.startswith("image/"):
            raise CrawlError("media URL did not return an allowlisted image MIME type")
        detected_type = sniff_image_type(body)
        if detected_type != content_type:
            raise CrawlError("image MIME header does not match file signature")
        width, height = image_dimensions(body, detected_type)
        if width is not None and height is not None:
            if width <= 0 or height <= 0 or width > 50000 or height > 50000 or width * height > 100_000_000:
                raise CrawlError("image dimensions exceed safety limits")
        return {
            "url": url,
            "final_url": final_url,
            "content_type": content_type,
            "status": status,
            "fetched_at": datetime.now(timezone.utc).isoformat(),
            "byte_size": len(body),
            "sha256": hashlib.sha256(body).hexdigest(),
            "width": width,
            "height": height,
            "mime_verified": True,
            "dimensions_verified": width is not None and height is not None,
            "verification_status": "FETCHED_AND_MIME_VERIFIED",
            "original_asset_status": "NOT_ASSERTED"
        }

    def crawl_one(self, url: str) -> dict:
        url = validate_url(url, self.domains)
        robots = self._robots_for(url)
        if not robots.can_fetch(self.user_agent, url):
            return {"url": url, "status": "SKIPPED_ROBOTS"}
        body, content_type, final_url, status = self._fetch(url)
        text = ""
        title = ""
        canonical_url = None
        language = None
        media_candidates = []
        extraction_status = "EXTRACTED"
        if content_type == "text/html":
            parser = TextExtractor()
            parser.feed(body.decode("utf-8", errors="replace"))
            text = parser.text()
            title = parser.title()[:500]
            language = parser.language
            media_candidates = normalize_media_candidates(parser.media_candidates, final_url)
            if parser.canonical_href:
                candidate = urllib.parse.urljoin(final_url, parser.canonical_href)
                parsed_canonical = urllib.parse.urlsplit(candidate)
                try:
                    canonical_url = validate_url(candidate, self.domains)
                except CrawlError:
                    canonical_url = None
        elif content_type == "text/plain":
            text = body.decode("utf-8", errors="replace")
        elif content_type == "application/pdf":
            if self.tika_url:
                try:
                    text = parse_bytes(body, content_type, self.tika_url, self.timeout)
                    extraction_status = "EXTRACTED_TIKA"
                except (OSError, ValueError, urllib.error.URLError, TimeoutError) as exc:
                    extraction_status = f"TIKA_ERROR_{type(exc).__name__}"
            else:
                extraction_status = "FETCHED_NOT_PARSED"
        return {
            "url": url,
            "final_url": final_url,
            "canonical_url": canonical_url,
            "language": language,
            "title": title,
            "media_candidates": media_candidates,
            "status": status,
            "content_type": content_type,
            "fetched_at": datetime.now(timezone.utc).isoformat(),
            "byte_size": len(body),
            "sha256": hashlib.sha256(body).hexdigest(),
            "text": text[:200000],
            "extraction_status": extraction_status,
            "provenance": "explicit_seed_url",
            "crawler": "PrivateSearchResearchBot/0.1"
        }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", action="append", required=True, help="Explicit seed URL; repeat for multiple URLs.")
    parser.add_argument("--registry", required=True, help="CSV source registry; only reviewed rows marked approved are eligible.")
    parser.add_argument("--output", default="crawl-results.jsonl")
    parser.add_argument("--delay", type=float, default=DEFAULT_DELAY)
    parser.add_argument("--max-bytes", type=int, default=DEFAULT_MAX_BYTES)
    parser.add_argument("--timeout", type=float, default=10.0)
    parser.add_argument("--contact", required=True, help="Operator contact email or HTTPS page included in the crawler User-Agent.")
    parser.add_argument("--tika-url", default=None, help="Optional loopback-only Apache Tika endpoint for PDF extraction.")
    args = parser.parse_args()
    if args.delay < 1.0 or args.max_bytes < 1024 or args.timeout <= 0:
        parser.error("--delay must be >=1s, --max-bytes >=1024 and --timeout >0")
    try:
        domains = load_approved_domains(args.registry)
    except OSError as exc:
        parser.error(f"cannot read source registry: {type(exc).__name__}")
    if not domains:
        parser.error("registry has no reviewed, approved domains with terms_url")
    crawler = PoliteCrawler(domains, args.delay, args.max_bytes, args.timeout, args.contact, args.tika_url)
    results = []
    for url in args.url:
        try:
            results.append(crawler.crawl_one(url))
        except CrawlError as exc:
            results.append({"url": url, "status": "ERROR", "error": str(exc)})
    Path(args.output).write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in results), encoding="utf-8")
    print(json.dumps({"requested": len(args.url), "fetched": sum(x.get("status") == 200 for x in results),
                      "skipped": sum(x.get("status") == "SKIPPED_ROBOTS" for x in results),
                      "errors": sum(x.get("status") == "ERROR" for x in results)}))
    return 0 if not any(x.get("status") == "ERROR" for x in results) else 2


if __name__ == "__main__":
    sys.exit(main())
