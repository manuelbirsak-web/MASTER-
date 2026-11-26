import unittest
from unittest.mock import patch

from federated_search import canonical_key, merge_results, validate_endpoint, search_searxng, safe_http_url, search_opensearch


class FederatedSearchTests(unittest.TestCase):
    def test_canonical_key_removes_fragment_and_tracking_params(self):
        self.assertEqual(
            canonical_key("https://Example.org/a?x=1&fbclid=abc#section"),
            "https://example.org/a?x=1"
        )

    def test_merge_deduplicates_without_losing_first_source(self):
        external = [{"url": "https://example.org/a?gclid=123", "source": "external_provider"}]
        local = [{"url": "https://example.org/a", "source": "first_party_index"}]
        merged = merge_results([external, local], 10)
        self.assertEqual(len(merged), 1)
        self.assertEqual(merged[0]["source"], "external_provider")

    def test_endpoint_defaults_to_loopback_only(self):
        self.assertEqual(validate_endpoint("http://127.0.0.1:8080"), "http://127.0.0.1:8080")
        with self.assertRaises(ValueError):
            validate_endpoint("https://example.org")

    def test_endpoint_rejects_embedded_credentials(self):
        with self.assertRaises(ValueError):
            validate_endpoint("http://user:pass@127.0.0.1:8080")

    @patch("federated_search._http_json", return_value={"results": [{
        "title": "Image result", "url": "https://example.org/page",
        "img_src": "https://cdn.example.org/image.jpg", "engine": "test"
    }]})
    def test_external_image_result_separates_asset_and_source_page(self, _):
        results = search_searxng("http://127.0.0.1:8080", "image", 10, 1, "images")
        self.assertEqual(results[0]["url"], "https://cdn.example.org/image.jpg")
        self.assertEqual(results[0]["source_page"], "https://example.org/page")
        self.assertEqual(results[0]["media"]["original_asset_status"], "NOT_ASSERTED")

    def test_merge_keeps_distinct_paths(self):
        items = [
            {"url": "https://example.org/a"},
            {"url": "https://example.org/b"}
        ]
        self.assertEqual(len(merge_results([items], 10)), 2)

    @patch("federated_search.search_opensearch", return_value=[])
    @patch("federated_search.search_searxng")
    def test_external_provider_is_not_called_by_default(self, searx, opensearch):
        from federated_search import federated_search
        result = federated_search(
            "private index", "http://127.0.0.1:8080",
            "http://127.0.0.1:9200", "test"
        )
        searx.assert_not_called()
        self.assertFalse(result["external_queries_enabled"])

    @patch("federated_search.search_opensearch", side_effect=TimeoutError())
    @patch("federated_search.search_searxng", return_value=[
        {"url": "https://example.org/a", "source": "external_provider"}
    ])
    def test_provider_failure_returns_partial_results(self, searx, opensearch):
        from federated_search import federated_search
        result = federated_search(
            "  privacy   search ", "http://127.0.0.1:8080",
            "http://127.0.0.1:9200", "test", allow_remote=False, include_external=True
        )
        self.assertTrue(result["partial"])
        self.assertEqual(result["result_count"], 1)
        self.assertEqual(result["query_retention"], "disabled")


if __name__ == "__main__":
    unittest.main()
