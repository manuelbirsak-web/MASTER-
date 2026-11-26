import unittest

from media_probe import probe_candidates


class FakeCrawler:
    def probe_media(self, url):
        dimensions = {"https://example.org/small.jpg": (320, 200), "https://example.org/large.jpg": (1920, 1080)}[url]
        return {
            "url": url, "status": 200, "mime_verified": True,
            "width": dimensions[0], "height": dimensions[1],
            "verification_status": "FETCHED_AND_MIME_VERIFIED",
            "original_asset_status": "NOT_ASSERTED"
        }


class MediaProbeTests(unittest.TestCase):
    def test_largest_candidate_is_marked_without_claiming_original(self):
        records = [{
            "url": "https://example.org/page",
            "sha256": "page-hash",
            "media_candidates": [
                {"url": "https://example.org/small.jpg", "source": "img_src"},
                {"url": "https://example.org/large.jpg", "source": "img_srcset"}
            ]
        }]
        results = probe_candidates(records, FakeCrawler())
        largest = next(item for item in results if item["width"] == 1920)
        smaller = next(item for item in results if item["width"] == 320)
        self.assertTrue(largest["largest_verified_candidate_on_page"])
        self.assertFalse(smaller["largest_verified_candidate_on_page"])
        self.assertEqual(largest["original_asset_status"], "NOT_ASSERTED")
        self.assertEqual(largest["source_page_hash"], "page-hash")


    def test_malformed_records_and_candidate_containers_are_skipped(self):
        records = [
            None,
            {"url": "https://example.org/page", "media_candidates": "not-a-list"},
            {"url": "https://example.org/page", "media_candidates": [None, {"url": 42}, {"url": ""}]}
        ]
        self.assertEqual(probe_candidates(records, FakeCrawler()), [])


if __name__ == "__main__":
    unittest.main()
