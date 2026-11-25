import unittest

from search_api import parse_payload, validate_bind_host


class SearchApiTests(unittest.TestCase):
    def test_bind_host_must_be_loopback(self):
        self.assertEqual(validate_bind_host("127.0.0.1"), "127.0.0.1")
        self.assertEqual(validate_bind_host("localhost"), "localhost")
        with self.assertRaises(ValueError):
            validate_bind_host("0.0.0.0")

    def test_search_payload(self):
        self.assertEqual(parse_payload(b'{"query":"private search"}'), ("private search", False, "general"))
        self.assertEqual(parse_payload(b'{"query":"web","include_external":true}'), ("web", True, "general"))

    def test_query_length_is_bounded(self):
        with self.assertRaises(ValueError):
            parse_payload(json_bytes("x" * 501))

    def test_external_toggle_must_be_boolean(self):
        with self.assertRaises(ValueError):
            parse_payload(b'{"query":"web","include_external":"yes"}')

    def test_json_body_must_be_an_object(self):
        with self.assertRaises(ValueError):
            parse_payload(b'["web"]')

    def test_image_category_is_accepted(self):
        self.assertEqual(
            parse_payload(b'{"query":"mountain","category":"images"}'),
            ("mountain", False, "images")
        )

    def test_unknown_category_is_rejected(self):
        with self.assertRaises(ValueError):
            parse_payload(b'{"query":"mountain","category":"private"}')


def json_bytes(query):
    import json
    return json.dumps({"query": query}).encode("utf-8")


if __name__ == "__main__":
    unittest.main()
