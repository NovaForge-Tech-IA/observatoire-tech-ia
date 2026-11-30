import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"


class AtelierStudioTests(unittest.TestCase):
    def test_studio_assets_are_linked(self):
        html = (SITE / "atelier.html").read_text(encoding="utf-8")
        self.assertIn('href="./atelier-pro.css"', html)
        self.assertIn('src="./atelier-pro.js"', html)
        self.assertTrue((SITE / "atelier-pro.css").is_file())
        self.assertTrue((SITE / "atelier-pro.js").is_file())

    def test_project_brief_has_expected_fields_and_output(self):
        html = (SITE / "atelier.html").read_text(encoding="utf-8")
        for field in ("studio-idea", "studio-kind", "studio-platform",
                      "studio-level", "studio-budget", "studio-priority",
                      "studio-prompt", "studio-plan", "studio-copy",
                      "studio-download"):
            self.assertIn(f'id="{field}"', html)

    def test_free_tool_catalogue_uses_official_https_destinations(self):
        html = (SITE / "atelier.html").read_text(encoding="utf-8")
        for host in ("cline.bot", "aider.chat", "all-hands.dev",
                     "codeassist.google", "godotengine.org", "www.blender.org",
                     "penpot.app", "www.gimp.org", "kdenlive.org",
                     "www.audacityteam.org", "pages.github.com",
                     "developers.cloudflare.com", "playwright.dev"):
            self.assertIn("https://" + host, html)
        self.assertIn("rel=" + '"noopener noreferrer"', html)

    def test_local_copilot_discloses_no_live_model_connection(self):
        html = (SITE / "atelier.html").read_text(encoding="utf-8")
        js = (SITE / "atelier-pro.js").read_text(encoding="utf-8")
        self.assertIn("ne prétend pas être un modèle IA connecté", html)
        self.assertIn("Aucun texte n'a été envoyé à un service externe", js)
        self.assertNotIn("fetch(", js)

    def test_prompt_includes_quality_security_and_zero_budget_constraints(self):
        js = (SITE / "atelier-pro.js").read_text(encoding="utf-8")
        self.assertIn("sécurité", js.lower())
        self.assertIn("tests", js.lower())
        self.assertIn("0 €", js)
        self.assertIn("Ne déclenche aucun achat", js)


if __name__ == "__main__":
    unittest.main()
