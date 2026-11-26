import tempfile
import unittest
from pathlib import Path

from apply_retention import retention_query


class RetentionTests(unittest.TestCase):
    def test_only_approved_sources_get_retention_clauses(self):
        csv_data = ("source_id,domain,source_type,terms_url,robots_url,permission_status,retention_days\\n"
                    "source-a,example.org,web,https://example.org/terms,https://example.org/robots.txt,approved,30\\n"
                    "source-b,pending.org,web,https://pending.org/terms,https://pending.org/robots.txt,pending,7\\n")
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "registry.csv"
            path.write_text(csv_data.replace("\\\\n", "\\n"), encoding="utf-8")
            query = retention_query(str(path))
        self.assertIn({"term": {"source_id": "source-a"}}, query["bool"]["should"][0]["bool"]["must"])
        self.assertIn({"range": {"fetched_at": {"lt": "now-30d"}}}, query["bool"]["should"][0]["bool"]["must"])
        self.assertEqual(len(query["bool"]["should"]), 1)

    def test_empty_approved_registry_matches_nothing(self):
        csv_data = "source_id,domain,permission_status,retention_days\\n"
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "registry.csv"
            path.write_text(csv_data.replace("\\\\n", "\\n"), encoding="utf-8")
            self.assertEqual(retention_query(str(path)), {"match_none": {}})

    def test_invalid_approved_retention_fails_closed(self):
        csv_data = "source_id,domain,permission_status,retention_days\\nsource-a,example.org,approved,0\\n"
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "registry.csv"
            path.write_text(csv_data.replace("\\\\n", "\\n"), encoding="utf-8")
            with self.assertRaises(ValueError):
                retention_query(str(path))


if __name__ == "__main__":
    unittest.main()
