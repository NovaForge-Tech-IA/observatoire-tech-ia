import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class RemovedCityTests(unittest.TestCase):
    def test_virtual_city_page_is_removed(self):
        self.assertFalse((ROOT / "site" / "ville-demo.html").exists())

    def test_public_dashboard_has_no_virtual_city_link(self):
        html = (ROOT / "site" / "espace.html").read_text(encoding="utf-8")
        self.assertNotIn("ville-demo.html", html)
        self.assertNotIn("Ville simulée 2D/3D", html)


if __name__ == "__main__":
    unittest.main()
