import unittest

from zyveriq_orchestrator import TaskValidationError, dispatch_task


class OrchestratorTests(unittest.TestCase):
    def test_research_brief_keeps_source_provenance(self):
        result = dispatch_task({
            "type": "research_brief",
            "payload": {
                "question": "Quelles nouveautés en IA ?",
                "sources": [{
                    "url": "https://example.org/report",
                    "title": "Rapport public",
                    "publisher": "Exemple",
                }],
            },
        })
        self.assertEqual(result["source_count"], 1)
        self.assertEqual(result["verification_status"],
                         "references_supplied_not_independently_verified")

    def test_rejects_non_https_sources(self):
        with self.assertRaises(TaskValidationError):
            dispatch_task({"type": "research_brief", "payload": {
                "question": "Question", "sources": [{"url": "http://example.org"}]
            }})

    def test_rejects_unknown_task_and_shell_like_payload(self):
        with self.assertRaises(TaskValidationError):
            dispatch_task({"type": "shell", "payload": {"command": "rm -rf /"}})

    def test_lesson_outline_is_explicitly_an_outline(self):
        result = dispatch_task({
            "type": "lesson_outline",
            "payload": {"topic": "Python", "level": "débutant"},
        })
        self.assertEqual(result["status"], "outline_only_not_a_generated_course")
        self.assertGreaterEqual(len(result["sections"]), 4)

    def test_quality_check_flags_missing_sources(self):
        result = dispatch_task({
            "type": "quality_check",
            "payload": {"content": "Texte de test suffisamment long " * 4},
        })
        self.assertTrue(any("Aucune source" in warning for warning in result["warnings"]))

    def test_rejects_credentials_embedded_in_url(self):
        with self.assertRaises(TaskValidationError):
            dispatch_task({"type": "research_brief", "payload": {
                "question": "Question",
                "sources": [{"url": "https://user:pass@example.org/"}],
            }})


if __name__ == "__main__":
    unittest.main()
