import unittest
from unittest.mock import MagicMock, patch
from pathlib import Path
import tempfile

from polite_crawler import CrawlError, PublicAddressHTTPSConnection, TextExtractor, load_approved_domains, normalize_media_candidates, validate_url, sniff_image_type, image_dimensions, validate_content_length


class CrawlerPolicyTests(unittest.TestCase):
    @patch("polite_crawler.is_public_host", return_value=True)
    def test_allowlisted_domain(self, _):
        self.assertEqual(
            validate_url("https://example.org/path?q=1#frag", {"example.org"}),
            "https://example.org/path?q=1"
        )

    @patch("polite_crawler.is_public_host", return_value=True)
    def test_rejects_domain_suffix_spoof(self, _):
        with self.assertRaises(CrawlError):
            validate_url("https://example.org.attacker.test/", {"example.org"})

    @patch("polite_crawler.is_public_host", return_value=True)
    def test_rejects_unregistered_subdomain(self, _):
        with self.assertRaises(CrawlError):
            validate_url("https://www.example.org/", {"example.org"})

    def test_rejects_non_http_scheme(self):
        with self.assertRaises(CrawlError):
            validate_url("file:///etc/passwd", {"example.org"})

    def test_rejects_plain_http(self):
        with self.assertRaises(CrawlError):
            validate_url("http://example.org/", {"example.org"})

    def test_rejects_userinfo(self):
        with self.assertRaises(CrawlError):
            validate_url("https://user:pass@example.org/", {"example.org"})

    @patch("polite_crawler.is_public_host", return_value=True)
    def test_rejects_invalid_port(self, _):
        with self.assertRaises(CrawlError):
            validate_url("https://example.org:invalid/", {"example.org"})

    def test_nasa_candidate_is_not_implicitly_approved(self):
        from pathlib import Path
        registry = Path(__file__).resolve().parents[1] / "source-registry-template.csv"
        self.assertEqual(load_approved_domains(str(registry)), set())

    def test_html_declared_language_is_extracted(self):
        parser = TextExtractor()
        parser.feed('<html lang="nl-NL"><head><title>Test</title></head><body>Hallo</body></html>')
        self.assertEqual(parser.language, "nl-nl")

    def test_content_length_rejects_malformed_negative_and_oversized_values(self):
        for value in ("unknown", "-1"):
            with self.subTest(value=value), self.assertRaises(CrawlError):
                validate_content_length(value, 1024)
        with self.assertRaisesRegex(CrawlError, "exceeds size limit"):
            validate_content_length("1025", 1024)

    def test_content_length_accepts_missing_and_within_limit_values(self):
        self.assertIsNone(validate_content_length(None, 1024))
        self.assertIsNone(validate_content_length("1024", 1024))

    @patch("polite_crawler.socket.socket")
    @patch("polite_crawler.socket.getaddrinfo")
    def test_pinned_https_connection_uses_resolved_ip_and_original_tls_hostname(self, getaddrinfo, socket_factory):
        import socket
        getaddrinfo.return_value = [
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("8.8.8.8", 443))
        ]
        raw_socket = MagicMock()
        tls_socket = MagicMock()
        socket_factory.return_value = raw_socket
        connection = PublicAddressHTTPSConnection("example.org", timeout=1)
        context = MagicMock()
        context.wrap_socket.return_value = tls_socket
        connection._context = context
        connection.connect()
        raw_socket.connect.assert_called_once_with(("8.8.8.8", 443))
        context.wrap_socket.assert_called_once_with(raw_socket, server_hostname="example.org")
        self.assertIs(connection.sock, tls_socket)
    @patch("polite_crawler.socket.getaddrinfo")
    def test_pinned_https_connection_rejects_private_dns_answer_before_connect(self, getaddrinfo):
        import socket
        getaddrinfo.return_value = [
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 443))
        ]
        connection = PublicAddressHTTPSConnection("example.org", timeout=1)
        with self.assertRaisesRegex(OSError, "non-public address"):
            connection.connect()
        getaddrinfo.assert_called_once_with("example.org", 443, type=socket.SOCK_STREAM)

    @patch("polite_crawler.socket.getaddrinfo")
    def test_pinned_https_connection_rejects_mixed_public_and_private_answers(self, getaddrinfo):
        import socket
        getaddrinfo.return_value = [
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", 443)),
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("10.0.0.8", 443))
        ]
        connection = PublicAddressHTTPSConnection("example.org", timeout=1)
        with self.assertRaisesRegex(OSError, "non-public address"):
            connection.connect()
    def test_rejects_whitespace_and_backslashes_in_urls(self):
        for value in ("https://example.org/a b", "https://example.org\\\\@attacker.test/", "https://example.org/\\\\path"):
            with self.subTest(value=value):
                with self.assertRaises(CrawlError):
                    validate_url(value, {"example.org"})
    def test_registry_only_allows_reviewed_approved_sources(self):
        csv_data = (
            "source_id,domain,terms_url,robots_url,permission_status,reviewed_at,opt_out_contact\n"
            "ok,example.org,https://example.org/terms,https://example.org/robots.txt,approved,2026-11-25,mailto:ops@example.org\n"
            "pending,pending.test,https://pending.test/terms,https://pending.test/robots.txt,pending,,mailto:ops@example.org\n"
            "unreviewed,unreviewed.test,https://unreviewed.test/terms,https://unreviewed.test/robots.txt,approved,,mailto:ops@example.org\n"
            "wrongrobots,wrongrobots.test,https://wrongrobots.test/terms,https://other.test/robots.txt,approved,2026-11-25,mailto:ops@example.org\n"
        )
        with tempfile.TemporaryDirectory() as folder:
            registry = Path(folder) / "registry.csv"
            registry.write_text(csv_data, encoding="utf-8")
            self.assertEqual(load_approved_domains(str(registry)), {"example.org"})

    @patch("polite_crawler.is_public_host", return_value=False)
    def test_rejects_non_public_host(self, _):
        with self.assertRaises(CrawlError):
            validate_url("https://example.org/", {"example.org"})

    def test_html_extractor_collects_unverified_media_candidates(self):
        parser = TextExtractor()
        parser.feed("<meta property='og:image' content='/preview.jpg'><meta property='og:image' content='javascript:alert(1)'><img src='/small.jpg' srcset='/small.jpg 320w, /large.jpg 1280w' width='320' alt='Example'>")
        normalized = normalize_media_candidates(parser.media_candidates, "https://example.org/page")
        urls = [item["url"] for item in normalized]
        self.assertIn("https://example.org/preview.jpg", urls)
        self.assertIn("https://example.org/small.jpg", urls)
        self.assertIn("https://example.org/large.jpg", urls)
        self.assertNotIn("javascript:alert(1)", urls)
        self.assertTrue(all(item["verification_status"] == "UNVERIFIED" for item in normalized))
        self.assertTrue(all(item["classification"] == "preview_or_candidate" for item in normalized))

    def test_png_mime_and_dimensions_are_verified_from_header(self):
        png = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000280000001e0")
        self.assertEqual(sniff_image_type(png), "image/png")
        self.assertEqual(image_dimensions(png, "image/png"), (640, 480))

    def test_unknown_image_signature_is_rejected(self):
        self.assertIsNone(sniff_image_type(b"not an image"))

    def test_html_extractor_omits_script_and_style(self):
        parser = TextExtractor()
        parser.feed("<title>Page title</title><link rel='canonical' href='/canonical'><h1>Title</h1><script>secret()</script><p>Hello</p><style>x{}</style>")
        self.assertIn("Title", parser.text())
        self.assertIn("Hello", parser.text())
        self.assertEqual(parser.title(), "Page title")
        self.assertEqual(parser.canonical_href, "/canonical")
        self.assertNotIn("secret", parser.text())
        self.assertNotIn("x{}", parser.text())


if __name__ == "__main__":
    unittest.main()
