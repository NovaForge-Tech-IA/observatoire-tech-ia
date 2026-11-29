"""Contrôles de sécurité et de présence pour l'éditeur visuel local."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "site" / "editeur.html"


class VisualEditorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = PAGE.read_text(encoding="utf-8")

    def test_editor_page_exists(self):
        self.assertTrue(PAGE.is_file())

    def test_preview_is_sandboxed(self):
        self.assertIn('id="preview"', self.html)
        self.assertIn('sandbox=""', self.html)

    def test_required_editing_controls_exist(self):
        for control in (
            'id="site-title"', 'id="hero-title"', 'id="intro"',
            'id="bg"', 'id="accent"', 'id="button-label"',
            'id="button-url"', 'id="add-text"', 'id="add-image"',
            'id="export"', 'id="reset"',
        ):
            with self.subTest(control=control):
                self.assertIn(control, self.html)

    def test_local_autosave_is_present(self):
        self.assertIn("localStorage.setItem", self.html)
        self.assertIn("localStorage.getItem", self.html)

    def test_user_text_is_html_escaped(self):
        self.assertIn("function esc(", self.html)
        self.assertIn("esc(b.text)", self.html)
        self.assertIn("esc(s[\"hero-title\"])", self.html)

    def test_button_url_is_restricted_to_http_protocols(self):
        self.assertIn('["https:","http:"]', self.html)

    def test_image_upload_has_size_limit(self):
        self.assertIn("f.size>1500000", self.html)
        self.assertIn("image/png,image/jpeg,image/webp,image/gif", self.html)

    def test_service_worker_caches_editor(self):
        worker = (ROOT / "site" / "sw.js").read_text(encoding="utf-8")
        self.assertIn('"./editeur.html"', worker)


if __name__ == "__main__":
    unittest.main()
