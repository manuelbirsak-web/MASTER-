import unittest
from unittest.mock import patch
import json
import sys
from apply_snapshot_retention import main, select_expired_snapshots


class SnapshotRetentionTests(unittest.TestCase):
    def setUp(self):
        self.now = 2_000_000_000_000
        self.payload = {"snapshots": [
            {"snapshot": "ps-daily-old", "state": "SUCCESS", "indices": ["private-search-content"], "include_global_state": False, "start_time_in_millis": self.now - 40 * 86400 * 1000},
            {"snapshot": "ps-daily-new", "state": "SUCCESS", "indices": ["private-search-content"], "start_time_in_millis": self.now - 2 * 86400 * 1000},
            {"snapshot": "other-old", "state": "SUCCESS", "indices": ["other-index"], "include_global_state": False, "start_time_in_millis": self.now - 40 * 86400 * 1000},
            {"snapshot": "ps-running", "state": "IN_PROGRESS", "start_time_in_millis": self.now - 40 * 86400 * 1000},
            {"snapshot": "ps-global", "state": "SUCCESS", "indices": ["private-search-content"], "include_global_state": True, "start_time_in_millis": self.now - 40 * 86400 * 1000},
            {"snapshot": "ps-no-date", "state": "SUCCESS"},
            {"snapshot": "ps-malformed", "state": "SUCCESS", "indices": [{}], "include_global_state": False, "start_time_in_millis": self.now - 40 * 86400 * 1000},
            None
        ]}

    def test_only_expired_successful_snapshots_with_prefix_selected(self):
        self.assertEqual(select_expired_snapshots(self.payload, "ps-", 30, self.now, "private-search-content"), ["ps-daily-old"])

    def test_no_matching_prefix_returns_empty(self):
        self.assertEqual(select_expired_snapshots(self.payload, "archive-", 30, self.now, "private-search-content"), [])

    @patch("apply_snapshot_retention.time.time", return_value=2_000_000_000)
    @patch("apply_snapshot_retention.validate_endpoint", return_value="http://127.0.0.1:9200")
    @patch("apply_snapshot_retention.request")
    @patch("sys.argv", ["apply_snapshot_retention.py", "--repository", "snapshots", "--prefix", "ps-", "--index", "private-search-content", "--retention-days", "30"])
    def test_preview_never_deletes(self, request_mock, _endpoint, _clock):
        request_mock.return_value = (200, json.dumps(self.payload))
        self.assertEqual(main(), 0)
        request_mock.assert_called_once()
        self.assertEqual(request_mock.call_args.args[1], "GET")

    @patch("apply_snapshot_retention.time.time", return_value=2_000_000_000)
    @patch("apply_snapshot_retention.validate_endpoint", return_value="http://127.0.0.1:9200")
    @patch("apply_snapshot_retention.request")
    @patch("sys.argv", ["apply_snapshot_retention.py", "--repository", "snapshots", "--prefix", "ps-", "--index", "private-search-content", "--retention-days", "30", "--apply"])
    def test_apply_deletes_only_the_expired_snapshot(self, request_mock, _endpoint, _clock):
        request_mock.side_effect = [(200, json.dumps(self.payload)), (200, json.dumps({"acknowledged": True}))]
        self.assertEqual(main(), 0)
        self.assertEqual(request_mock.call_count, 2)
        self.assertEqual(request_mock.call_args_list[1].args[1], "DELETE")
        self.assertTrue(request_mock.call_args_list[1].args[0].endswith("/ps-daily-old"))
    def test_invalid_payload_and_retention_fail_closed(self):
        with self.assertRaises(ValueError):
            select_expired_snapshots({}, "ps-", 30, self.now, "private-search-content")
        with self.assertRaises(ValueError):
            select_expired_snapshots(self.payload, "ps-", 0, self.now, "private-search-content")
        with self.assertRaises(ValueError):
            select_expired_snapshots(self.payload, "../", 30, self.now, "private-search-content")


if __name__ == "__main__":
    unittest.main()
