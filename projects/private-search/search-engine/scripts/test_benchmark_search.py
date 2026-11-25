import unittest

from benchmark_search import ndcg_at_k, precision_at_k, recall_at_k


class BenchmarkMetricTests(unittest.TestCase):
    def test_precision_at_k_uses_k_denominator(self):
        self.assertEqual(precision_at_k(["a", "x", "b"], {"a", "b"}, 3), 2 / 3)

    def test_recall_at_k(self):
        self.assertEqual(recall_at_k(["a", "x"], {"a", "b"}, 2), 0.5)

    def test_recall_empty_relevance_is_zero(self):
        self.assertEqual(recall_at_k(["a"], set(), 10), 0.0)

    def test_ndcg_perfect_order_is_one(self):
        self.assertAlmostEqual(ndcg_at_k(["a", "b"], {"a", "b"}, 10), 1.0)

    def test_ndcg_zero_when_no_relevant_results(self):
        self.assertEqual(ndcg_at_k(["x", "y"], {"a"}, 10), 0.0)

    def test_duplicate_results_do_not_inflate_precision_or_recall(self):
        self.assertAlmostEqual(precision_at_k(["a", "a", "x"], {"a"}, 3), 1 / 3)
        self.assertEqual(recall_at_k(["a", "a"], {"a", "b"}, 10), 0.5)

    def test_non_positive_k_is_rejected(self):
        with self.assertRaises(ValueError):
            precision_at_k(["a"], {"a"}, 0)


if __name__ == "__main__":
    unittest.main()
