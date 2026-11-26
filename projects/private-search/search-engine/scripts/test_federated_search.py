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

    def test_duplicate_merge_preserves_all_provider_provenance(self):
        external = [{"url": "https://example.org/page?gclid=1", "source": "external_provider", "provider": "searxng"}]
        local = [{"url": "https://example.org/page", "canonical_url": "https://example.org/page", "source": "first_party_index", "provider": "approved-source"}]
        merged = merge_results([external, local], 10)
        self.assertEqual(len(merged), 1)
        self.assertEqual(len(merged[0]["provenance_sources"]), 2)
        self.assertEqual({item["provider"] for item in merged[0]["provenance_sources"]}, {"searxng", "approved-source"})
        self.assertGreater(merged[0]["fusion_score"], 0)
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



    def test_result_urls_reject_userinfo_invalid_ports_and_unsafe_schemes(self):
        self.assertFalse(safe_http_url("https://user:pass@example.org/image.jpg"))
        self.assertFalse(safe_http_url("https://example.org:99999/image.jpg"))
        self.assertFalse(safe_http_url("javascript:alert(1)"))
        self.assertFalse(safe_http_url("http://example.org/image.jpg", https_only=True))
        self.assertTrue(safe_http_url("https://cdn.example.org/image.jpg", https_only=True))

    def test_result_urls_reject_whitespace_and_backslashes(self):
        for value in ("https://example.org/a b", "https://example.org\\\\@evil.example/", "https://example.org/\\\\path"):
            with self.subTest(value=value):
                self.assertFalse(safe_http_url(value))
    @patch("federated_search._http_json", return_value={"results": [
        {"title": "spoof", "url": "https://good.example/page",
         "img_src": "https://user@evil.example/image.jpg"},
        {"title": "valid", "url": "https://good.example/page",
         "img_src": "https://cdn.example/image.jpg"}
    ]})
    def test_external_image_rejects_credential_bearing_asset_url(self, _):
        results = search_searxng("http://127.0.0.1:8080", "image", 10, 1, "images")
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["url"], "https://cdn.example/image.jpg")

    @patch("federated_search._http_json", return_value={"results": {"unexpected": "object"}})
    def test_searxng_rejects_malformed_results_container(self, _):
        with self.assertRaises(ValueError):
            search_searxng("http://127.0.0.1:8080", "x", 10, 1)

    @patch("federated_search._http_json", return_value={"results": []})
    def test_forum_category_maps_to_searxng_social_media(self, http_json):
        search_searxng("http://127.0.0.1:8080", "topic", 10, 1, "forums")
        self.assertEqual(http_json.call_args.args[2]["categories"], "social media")

    @patch("federated_search._http_json", return_value={"hits": {"hits": []}})
    def test_document_category_filters_pdf_content_type(self, http_json):
        search_opensearch("http://127.0.0.1:9200", "idx", "report", 10, 1, "files")
        payload = http_json.call_args.args[2]
        self.assertEqual(payload["query"]["bool"]["filter"][0]["term"]["content_type"], "application/pdf")

    @patch("federated_search._http_json", return_value={"hits": {"hits": []}})
    def test_video_category_filters_reviewed_video_source_type(self, http_json):
        search_opensearch("http://127.0.0.1:9200", "idx", "clip", 10, 1, "videos")
        payload = http_json.call_args.args[2]
        self.assertEqual(payload["query"]["bool"]["filter"][0]["term"]["source_type"], "video")
    @patch("federated_search._http_json", return_value={"results": []})
    def test_searxng_receives_time_language_and_domain_filters(self, http_json):
        from federated_search import search_searxng
        search_searxng("http://127.0.0.1:8080", "privacy", 10, 1, "general",
                       {"time_range": "week", "language": "nl", "domain": "example.org"})
        form = http_json.call_args.args[2]
        self.assertEqual(form["time_range"], "week")
        self.assertEqual(form["language"], "nl")
        self.assertEqual(form["q"], "site:example.org privacy")

    @patch("federated_search._http_json", return_value={"hits": {"hits": []}})
    def test_opensearch_receives_date_language_and_domain_filters(self, http_json):
        from federated_search import search_opensearch
        search_opensearch("http://127.0.0.1:9200", "idx", "privacy", 10, 1, "general",
                          {"time_range": "month", "language": "nl", "domain": "example.org"})
        payload = http_json.call_args.args[2]
        filters = payload["query"]["bool"]["filter"]
        self.assertIn({"range": {"fetched_at": {"gte": "now-30d"}}}, filters)
        self.assertIn({"term": {"language": "nl"}}, filters)
        self.assertTrue(any("wildcard" in clause.get("bool", {}).get("should", [{}])[0] for clause in filters))

    @patch("federated_search.search_opensearch", return_value=[])
    @patch("federated_search.search_searxng")
    def test_first_party_provider_filter_never_forwards_query(self, searx, opensearch):
        from federated_search import federated_search
        result = federated_search("privacy", "http://127.0.0.1:8080", "http://127.0.0.1:9200",
                                  "idx", include_external=True,
                                  filters={"provider": "first_party_index"})
        searx.assert_not_called()
        self.assertFalse(result["external_queries_enabled"])

    def test_external_only_filter_requires_explicit_opt_in(self):
        from federated_search import federated_search
        with self.assertRaises(ValueError):
            federated_search("privacy", "http://127.0.0.1:8080", "http://127.0.0.1:9200",
                             "idx", filters={"provider": "external_provider"})

    def test_filter_schema_rejects_unexpected_and_unhashable_values(self):
        from federated_search import validate_search_filters
        for filters in ([], {"provider": []}, {"time_range": {}}, {"unexpected": "value"}):
            with self.subTest(filters=filters), self.assertRaises(ValueError):
                validate_search_filters(filters)

    def test_invalid_domain_filter_is_rejected(self):
        from federated_search import validate_search_filters
        for domain in ("https://example.org", "example.org/path", "bad domain"):
            with self.subTest(domain=domain), self.assertRaises(ValueError):
                validate_search_filters({"domain": domain})

    @patch("federated_search._http_json", return_value={"hits": []})
    def test_opensearch_rejects_malformed_hits_container(self, _):
        with self.assertRaises(ValueError):
            search_opensearch("http://127.0.0.1:9200", "test", "x", 10, 1)

if __name__ == "__main__":
    unittest.main()
