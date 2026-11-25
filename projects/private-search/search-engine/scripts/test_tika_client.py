import unittest
from unittest.mock import patch, MagicMock

from tika_client import MAX_INPUT_BYTES, parse_bytes, validate_tika_url


class TikaClientTests(unittest.TestCase):
    def test_only_loopback_endpoint_is_accepted(self):
        self.assertEqual(validate_tika_url("http://127.0.0.1:9998"), "http://127.0.0.1:9998")
        with self.assertRaises(ValueError):
            validate_tika_url("http://example.org:9998")

    def test_endpoint_credentials_are_rejected(self):
        with self.assertRaises(ValueError):
            validate_tika_url("http://user:pass@127.0.0.1:9998")

    def test_oversized_input_is_rejected_before_network(self):
        with self.assertRaises(ValueError):
            parse_bytes(b"x" * (MAX_INPUT_BYTES + 1), "application/pdf", "http://127.0.0.1:9998")

    @patch("tika_client.urllib.request.urlopen")
    def test_document_is_sent_with_put(self, open_url):
        response = MagicMock()
        response.status = 200
        response.read.return_value = b"Extracted PDF text"
        response.__enter__.return_value = response
        open_url.return_value = response
        result = parse_bytes(b"%PDF-test", "application/pdf", "http://127.0.0.1:9998")
        self.assertEqual(result, "Extracted PDF text")
        request = open_url.call_args.args[0]
        self.assertEqual(request.method, "PUT")
        self.assertTrue(request.full_url.endswith("/tika"))


if __name__ == "__main__":
    unittest.main()
