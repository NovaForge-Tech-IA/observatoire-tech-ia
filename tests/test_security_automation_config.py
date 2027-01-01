import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class SecurityAutomationConfigTests(unittest.TestCase):
    def test_advanced_security_scan_is_scheduled_daily(self):
        workflow = (ROOT / ".github" / "workflows" / "analyse-avancee.yml").read_text(encoding="utf-8")
        self.assertIn("schedule:", workflow)
        self.assertIn("cron: '23 5 * * *'", workflow)
        self.assertIn("pip-audit", workflow)
        self.assertIn("gitleaks/gitleaks-action", workflow)
        self.assertIn("github/codeql-action/analyze", workflow)
        self.assertIn("bandit -r", workflow)

    def test_dependabot_covers_only_declared_package_managers(self):
        config = (ROOT / ".github" / "dependabot.yml").read_text(encoding="utf-8")
        self.assertIn('package-ecosystem: "pip"', config)
        self.assertIn('package-ecosystem: "github-actions"', config)
        worker_package = (ROOT / "worker" / "package.json").read_text(encoding="utf-8")
        self.assertNotIn('"dependencies"', worker_package)
        self.assertNotIn('"devDependencies"', worker_package)


if __name__ == "__main__":
    unittest.main()
