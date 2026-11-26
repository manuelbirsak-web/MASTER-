import unittest
from pathlib import Path
import tempfile

from ingest_crawl_results import approved_source_ids, approved_source_types, build_document, merge_media_results


class CrawlIngestionTests(unittest.TestCase):
    def setUp(self):
        self.sources = {"example.org": "approved-example"}

    def test_preserves_approved_source_type(self):
        record = {"status": 200, "url": "https://example.org/page", "content_type": "text/html", "text": "news"}
        doc = build_document(record, self.sources, {"example.org": "news"})
        self.assertEqual(doc["source_type"], "news")

    def test_source_type_registry_uses_only_approved_rows(self):
        csv_data = ("source_id,domain,source_type,terms_url,robots_url,permission_status,reviewed_at,opt_out_contact\\n"
                    "news,news.example,news,https://news.example/terms,https://news.example/robots.txt,approved,2026-11-26,mailto:ops@example.org\\n"
                    "blocked,blocked.example,forum,https://blocked.example/terms,https://blocked.example/robots.txt,pending,2026-11-26,mailto:ops@example.org\\n")
        with tempfile.TemporaryDirectory() as folder:
            registry = Path(folder) / "registry.csv"
            registry.write_text(csv_data, encoding="utf-8")
            self.assertEqual(approved_source_types(str(registry)), {"news.example": "news"})
    def test_builds_document_for_approved_https_source(self):
        record = {
            "status": 200,
            "url": "https://example.org/page",
            "final_url": "https://example.org/page",
            "canonical_url": "https://example.org/canonical",
            "content_type": "text/html",
            "text": "Extracted page text",
            "title": "Example page",
            "sha256": "abc123",
            "fetched_at": "2026-11-25T12:00:00+00:00",
            "media_candidates": [{"url": "https://cdn.example.org/preview.jpg", "verification_status": "UNVERIFIED"}]
        }
        doc = build_document(record, self.sources)
        self.assertEqual(doc["source_id"], "approved-example")
        self.assertEqual(doc["canonical_url"], "https://example.org/canonical")
        self.assertEqual(doc["media_candidates"][0]["verification_status"], "UNVERIFIED")

    def test_registry_rejects_terms_credentials_and_query(self):
        csv_data = (
            "source_id,domain,terms_url,robots_url,permission_status,reviewed_at,opt_out_contact\n"
            "bad,example.org,https://user:pass@example.org/terms?x=1,https://example.org/robots.txt,approved,2026-11-26,mailto:ops@example.org\n"
            "good,good.org,https://good.org/terms,https://good.org/robots.txt,approved,2026-11-26,mailto:ops@good.org\n"
        )
        with tempfile.TemporaryDirectory() as folder:
            registry = Path(folder) / "registry.csv"
            registry.write_text(csv_data, encoding="utf-8")
            self.assertEqual(approved_source_ids(str(registry)), {"good.org": "good"})

    def test_canonical_url_must_remain_on_approved_host(self):
        record = {
            "status": 200,
            "url": "https://example.org/page",
            "canonical_url": "https://attacker.example/canonical",
            "content_type": "text/html",
            "text": "body"
        }
        doc = build_document(record, self.sources)
        self.assertEqual(doc["canonical_url"], "https://example.org/page")

    def test_rejects_source_url_with_userinfo(self):
        for url in (
            "https://user@example.org/page",
            "https://user:secret@example.org/page",
        ):
            with self.subTest(url=url):
                record = {"status": 200, "url": url, "content_type": "text/html"}
                self.assertIsNone(build_document(record, self.sources))

    def test_rejects_source_url_with_nonstandard_or_invalid_port(self):
        for url in (
            "https://example.org:8443/page",
            "https://example.org:not-a-port/page",
        ):
            with self.subTest(url=url):
                record = {"status": 200, "url": url, "content_type": "text/html"}
                self.assertIsNone(build_document(record, self.sources))

    def test_skips_unapproved_host(self):
        record = {"status": 200, "url": "https://other.org/page", "content_type": "text/html"}
        self.assertIsNone(build_document(record, self.sources))

    def test_skips_non_https_source(self):
        record = {"status": 200, "url": "http://example.org/page", "content_type": "text/html"}
        self.assertIsNone(build_document(record, self.sources))

    def test_skips_non_successful_fetch(self):
        record = {"status": "SKIPPED_ROBOTS", "url": "https://example.org/page", "content_type": "text/html"}
        self.assertIsNone(build_document(record, self.sources))

    def test_merges_verified_media_without_claiming_original(self):
        doc = {
            "url": "https://example.org/page",
            "content_hash": "pagehash",
            "media_candidates": [{"url": "https://example.org/image.jpg", "verification_status": "UNVERIFIED"}]
        }
        evidence = [{
            "url": "https://example.org/image.jpg",
            "source_page": "https://example.org/page",
            "source_page_hash": "pagehash",
            "mime_verified": True,
            "dimensions_verified": True,
            "content_type": "image/jpeg",
            "width": 1920,
            "height": 1080,
            "byte_size": 500000,
            "sha256": "asset-hash",
            "largest_verified_candidate_on_page": True
        }]
        merged = merge_media_results([doc], evidence)
        candidate = merged[0]["media_candidates"][0]
        self.assertTrue(candidate["mime_verified"])
        self.assertEqual(candidate["width"], 1920)
        self.assertEqual(candidate["original_asset_status"], "NOT_ASSERTED")


if __name__ == "__main__":
    unittest.main()
