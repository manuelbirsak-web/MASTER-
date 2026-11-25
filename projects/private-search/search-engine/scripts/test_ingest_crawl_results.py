import unittest

from ingest_crawl_results import build_document


class CrawlIngestionTests(unittest.TestCase):
    def setUp(self):
        self.sources = {"example.org": "approved-example"}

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

    def test_skips_unapproved_host(self):
        record = {"status": 200, "url": "https://other.org/page", "content_type": "text/html"}
        self.assertIsNone(build_document(record, self.sources))

    def test_skips_non_https_source(self):
        record = {"status": 200, "url": "http://example.org/page", "content_type": "text/html"}
        self.assertIsNone(build_document(record, self.sources))

    def test_skips_non_successful_fetch(self):
        record = {"status": "SKIPPED_ROBOTS", "url": "https://example.org/page", "content_type": "text/html"}
        self.assertIsNone(build_document(record, self.sources))


if __name__ == "__main__":
    unittest.main()
