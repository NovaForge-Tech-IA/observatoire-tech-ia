import json
import tempfile
import unittest
from datetime import UTC, datetime
from pathlib import Path

from memoire_erreurs import load_memory, record_failures
from veille_tendances import build_report


class ErrorMemoryTests(unittest.TestCase):
    def test_records_failure_without_logs_or_secrets_and_deduplicates(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "memory.jsonl"
            now = datetime(2026, 11, 29, tzinfo=UTC)
            record_failures([{"name": "python_tests", "status": "failed",
                              "return_code": 1, "stderr_tail": "password=secret"}], path, now)
            record_failures([{"name": "python_tests", "status": "failed",
                              "return_code": 1, "stderr_tail": "token=secret"}], path, now)
            entries = load_memory(path)
            self.assertEqual(len(entries), 1)
            self.assertEqual(entries[0]["occurrences"], 2)
            self.assertNotIn("secret", path.read_text(encoding="utf-8"))

    def test_ignores_passed_and_invalid_names(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "memory.jsonl"
            result = record_failures([
                {"name": "ok", "status": "passed"},
                {"name": "../private", "status": "failed"},
            ], path)
            self.assertEqual(result, [])
            self.assertFalse(path.exists())


class SocialTrendReportTests(unittest.TestCase):
    def test_report_contains_aggregates_not_personal_data(self):
        report = build_report(
            {"jeux vidéo": 8, "intelligence artificielle": 3},
            [{"title": "Nouvelle annonce", "publisher": "Source", "url": "https://example.org/a",
              "published": "2026-11-29", "source_type": "media"}],
            now=datetime(2026, 11, 29, tzinfo=UTC),
        )
        self.assertEqual(report["topics"][0]["topic"], "jeux vidéo")
        self.assertFalse(report["privacy"]["stores_account_ids"])
        self.assertFalse(report["privacy"]["stores_posts"])
        serialized = json.dumps(report, ensure_ascii=False)
        self.assertNotIn("username", serialized.lower())
        self.assertIn("https://example.org/a", serialized)

    def test_invalid_counts_are_ignored_and_non_https_sources_rejected(self):
        report = build_report({"x": -2, "y": "many"}, [
            {"title": "bad", "url": "http://example.org"}
        ])
        self.assertEqual(report["topics"], [])
        self.assertEqual(report["editorial_sources"], [])


if __name__ == "__main__":
    unittest.main()
