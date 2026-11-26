import unittest

from search_api import parse_payload, validate_bind_host


class SearchApiTests(unittest.TestCase):
    def test_bind_host_must_be_loopback(self):
        self.assertEqual(validate_bind_host("127.0.0.1"), "127.0.0.1")
        self.assertEqual(validate_bind_host("localhost"), "localhost")
        with self.assertRaises(ValueError):
            validate_bind_host("0.0.0.0")

    def test_host_header_requires_exact_loopback_host_and_bound_port(self):
        from search_api import validate_host_header
        self.assertEqual(validate_host_header("127.0.0.1:8765", 8765), ("127.0.0.1", 8765))
        self.assertEqual(validate_host_header("[::1]:8765", 8765), ("::1", 8765))
        for value in ("localhost.evil:8765", "127.0.0.1.evil:8765", "localhost:9999", "user@localhost:8765", "localhost:bad"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                validate_host_header(value, 8765)

    def test_origin_requires_same_http_loopback_origin(self):
        from search_api import validate_origin_header
        self.assertTrue(validate_origin_header("http://localhost:8765", "localhost", 8765))
        for value in ("https://localhost:8765", "http://localhost.evil:8765", "http://localhost:9999", "null"):
            with self.subTest(value=value):
                self.assertFalse(validate_origin_header(value, "localhost", 8765))

    def test_search_payload(self):
        self.assertEqual(parse_payload(b'{"query":"private search"}'), ("private search", False, "general", {}))
        self.assertEqual(parse_payload(b'{"query":"web","include_external":true}'), ("web", True, "general", {}))

    def test_query_length_is_bounded(self):
        with self.assertRaises(ValueError):
            parse_payload(json_bytes("x" * 501))

    def test_external_toggle_must_be_boolean(self):
        with self.assertRaises(ValueError):
            parse_payload(b'{"query":"web","include_external":"yes"}')

    def test_json_body_must_be_an_object(self):
        with self.assertRaises(ValueError):
            parse_payload(b'["web"]')

    def test_search_filters_are_passed_through_for_strict_validation(self):
        payload = b'{"query":"privacy","filters":{"provider":"first_party_index","time_range":"week","language":"nl","domain":"example.org"}}'
        parsed = parse_payload(payload)
        self.assertEqual(parsed[3]["provider"], "first_party_index")
        self.assertEqual(parsed[3]["time_range"], "week")
        self.assertEqual(parsed[3]["language"], "nl")
        self.assertEqual(parsed[3]["domain"], "example.org")

    def test_filter_payload_must_be_an_object(self):
        with self.assertRaises(ValueError):
            parse_payload(b'{"query":"privacy","filters":[]}')

    def test_image_category_is_accepted(self):
        self.assertEqual(
            parse_payload(b'{"query":"mountain","category":"images"}'),
            ("mountain", False, "images", {})
        )

    def test_all_supported_search_categories_are_accepted(self):
        for category in ("general", "images", "videos", "news", "files", "forums"):
            with self.subTest(category=category):
                self.assertEqual(parse_payload(json_bytes_with_category(category))[2], category)
    def test_unknown_category_is_rejected(self):
        with self.assertRaises(ValueError):
            parse_payload(b'{"query":"mountain","category":"private"}')

    def test_non_string_category_is_rejected_without_type_error(self):
        for category in ([], {}, 1, None):
            with self.subTest(category=category), self.assertRaises(ValueError):
                parse_payload(json_bytes_with_category(category))

    def test_invalid_utf8_is_rejected(self):
        with self.assertRaises(UnicodeDecodeError):
            parse_payload(b'{"query":"\xff"}')


def json_bytes_with_category(category):
    import json
    return json.dumps({"query": "mountain", "category": category}).encode("utf-8")


def json_bytes(query):
    import json
    return json.dumps({"query": query}).encode("utf-8")


if __name__ == "__main__":
    unittest.main()
