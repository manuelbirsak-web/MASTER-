import json
import unittest
from unittest.mock import patch

from polite_crawler import PoliteCrawler
from media_probe import probe_candidates
from ingest_crawl_results import build_document, merge_media_results, ingest


class RobotsAllow:
    def can_fetch(self, _agent, _url):
        return True


class CrawlToIndexPipelineTests(unittest.TestCase):
    def test_mocked_approved_crawl_media_verification_and_index_ingestion(self):
        crawler = PoliteCrawler({"example.org"}, 1, 1024 * 1024, 2, "mailto:ops@example.org")
        crawler._robots_for = lambda _url: RobotsAllow()
        html = (b"<html><head><title>Approved source</title><link rel=\"canonical\" href=\"https://example.org/article\"></head>"
                b"<body><p>Private search pipeline fixture.</p><img src=\"https://example.org/photo.png\" alt=\"Fixture photo\"></body></html>")
        png = bytes.fromhex("89504e470d0a1a0a") + bytes.fromhex("0000000d") + b"IHDR" + (640).to_bytes(4, "big") + (480).to_bytes(4, "big") + bytes.fromhex("0802000000")
        crawler._fetch = lambda url: (png, "image/png", url, 200) if url.endswith(".png") else (html, "text/html", url, 200)
        with patch("polite_crawler.is_public_host", return_value=True):
            page = crawler.crawl_one("https://example.org/start")
        self.assertEqual(page["title"], "Approved source")
        self.assertEqual(page["canonical_url"], "https://example.org/article")
        self.assertEqual(len(page["media_candidates"]), 1)
        with patch("polite_crawler.is_public_host", return_value=True):
            media = probe_candidates([page], crawler)
        self.assertEqual(len(media), 1)
        self.assertTrue(media[0]["mime_verified"])
        doc = build_document(page, {"example.org": "approved-fixture"}, {"example.org": "web"})
        merged = merge_media_results([doc], media)
        self.assertTrue(merged[0]["media_candidates"][0]["mime_verified"])
        self.assertEqual(merged[0]["media_candidates"][0]["original_asset_status"], "NOT_ASSERTED")
        with patch("ingest_crawl_results.request", side_effect=[(200, "{}"), (200, json.dumps({"errors": False})), (200, "{}")]) as request:
            self.assertEqual(ingest("http://127.0.0.1:9200", "pipeline-fixture", merged), 1)
        self.assertEqual(request.call_count, 3)
        bulk_call = request.call_args_list[1]
        self.assertIn("application/x-ndjson", bulk_call.args[3])


if __name__ == "__main__":
    unittest.main()
