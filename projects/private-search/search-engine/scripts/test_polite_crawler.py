import unittest
from unittest.mock import patch

from polite_crawler import CrawlError, TextExtractor, validate_url


class CrawlerPolicyTests(unittest.TestCase):
    @patch("polite_crawler.is_public_host", return_value=True)
    def test_allowlisted_domain(self, _):
        self.assertEqual(
            validate_url("https://docs.example.org/path?q=1#frag", {"example.org"}),
            "https://docs.example.org/path?q=1"
        )

    @patch("polite_crawler.is_public_host", return_value=True)
    def test_rejects_domain_suffix_spoof(self, _):
        with self.assertRaises(CrawlError):
            validate_url("https://example.org.attacker.test/", {"example.org"})

    def test_rejects_non_http_scheme(self):
        with self.assertRaises(CrawlError):
            validate_url("file:///etc/passwd", {"example.org"})

    def test_rejects_userinfo(self):
        with self.assertRaises(CrawlError):
            validate_url("https://user:pass@example.org/", {"example.org"})

    @patch("polite_crawler.is_public_host", return_value=False)
    def test_rejects_non_public_host(self, _):
        with self.assertRaises(CrawlError):
            validate_url("https://example.org/", {"example.org"})

    def test_html_extractor_omits_script_and_style(self):
        parser = TextExtractor()
        parser.feed("<h1>Title</h1><script>secret()</script><p>Hello</p><style>x{}</style>")
        self.assertIn("Title", parser.text())
        self.assertIn("Hello", parser.text())
        self.assertNotIn("secret", parser.text())
        self.assertNotIn("x{}", parser.text())


if __name__ == "__main__":
    unittest.main()
