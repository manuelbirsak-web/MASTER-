import unittest
from apply_snapshot_retention import select_expired_snapshots


class SnapshotRetentionTests(unittest.TestCase):
    def setUp(self):
        self.now = 2_000_000_000_000
        self.payload = {"snapshots": [
            {"snapshot": "ps-daily-old", "state": "SUCCESS", "indices": ["private-search-content"], "start_time_in_millis": self.now - 40 * 86400 * 1000},
            {"snapshot": "ps-daily-new", "state": "SUCCESS", "indices": ["private-search-content"], "start_time_in_millis": self.now - 2 * 86400 * 1000},
            {"snapshot": "other-old", "state": "SUCCESS", "indices": ["other-index"], "start_time_in_millis": self.now - 40 * 86400 * 1000},
            {"snapshot": "ps-running", "state": "IN_PROGRESS", "start_time_in_millis": self.now - 40 * 86400 * 1000},
            {"snapshot": "ps-no-date", "state": "SUCCESS"},
            None
        ]}

    def test_only_expired_successful_snapshots_with_prefix_selected(self):
        self.assertEqual(select_expired_snapshots(self.payload, "ps-", 30, self.now, "private-search-content"), ["ps-daily-old"])

    def test_no_matching_prefix_returns_empty(self):
        self.assertEqual(select_expired_snapshots(self.payload, "archive-", 30, self.now, "private-search-content"), [])

    def test_invalid_payload_and_retention_fail_closed(self):
        with self.assertRaises(ValueError):
            select_expired_snapshots({}, "ps-", 30, self.now, "private-search-content")
        with self.assertRaises(ValueError):
            select_expired_snapshots(self.payload, "ps-", 0, self.now, "private-search-content")
        with self.assertRaises(ValueError):
            select_expired_snapshots(self.payload, "../", 30, self.now, "private-search-content")


if __name__ == "__main__":
    unittest.main()
