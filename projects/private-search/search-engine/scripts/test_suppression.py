import json
import tempfile
import unittest
from pathlib import Path

from apply_suppressions import suppression_query
from suppression import add_suppression, is_suppressed, load_suppressions


class SuppressionTests(unittest.TestCase):
    def test_exact_url_domain_and_source_id_suppressions(self):
        registry = {"urls": ["https://example.org/remove"], "domains": ["blocked.test"], "source_ids": ["source-9"]}
        self.assertTrue(is_suppressed({"url": "https://example.org/remove"}, "ok", registry))
        self.assertTrue(is_suppressed({"url": "https://sub.blocked.test/page"}, "ok", registry))
        self.assertTrue(is_suppressed({"url": "https://allowed.test/page"}, "source-9", registry))
        self.assertFalse(is_suppressed({"url": "https://allowed.test/page"}, "ok", registry))

    def test_suppression_decisions_are_auditable_and_preserved(self):
        with tempfile.TemporaryDirectory() as folder:
            path = str(Path(folder) / "suppression.json")
            add_suppression(path, "domains", "example.org", "owner takedown", "TICKET-123")
            add_suppression(path, "source_ids", "source-2", "owner takedown", "TICKET-124")
            registry = load_suppressions(path)
            self.assertEqual(registry["domains"], ["example.org"])
            self.assertEqual(registry["source_ids"], ["source-2"])
            self.assertEqual(len(registry["decisions"]), 2)

    def test_invalid_suppression_registry_fails_closed(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "bad.json"
            path.write_text(json.dumps({"domains": "example.org"}), encoding="utf-8")
            with self.assertRaises(ValueError):
                load_suppressions(str(path))

    def test_empty_suppression_query_matches_nothing(self):
        self.assertEqual(suppression_query({"urls": [], "domains": [], "source_ids": []}), {"match_none": {}})


if __name__ == "__main__":
    unittest.main()
