import unittest

from ingest_crawl_results import build_document, merge_media_results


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
