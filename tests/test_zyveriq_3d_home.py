import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "site" / "index.html").read_text(encoding="utf-8")
CSS = (ROOT / "site" / "zyveriq-3d.css").read_text(encoding="utf-8")
JS = (ROOT / "site" / "zyveriq-3d.js").read_text(encoding="utf-8")


class Zyveriq3DHomeTests(unittest.TestCase):
    def test_homepage_loads_local_3d_assets(self):
        self.assertIn('href="./zyveriq-3d.css"', HTML)
        self.assertIn('src="./zyveriq-3d.js"', HTML)

    def test_hero_scene_is_decorative_and_has_three_orbits(self):
        self.assertIn('class="zy-hero-scene" aria-hidden="true"', HTML)
        self.assertIn("zy-orbit-one", HTML)
        self.assertIn("zy-orbit-two", HTML)
        self.assertIn("zy-orbit-three", HTML)

    def test_logo_surprise_is_localized_and_keeps_home_link(self):
        self.assertIn('class="brand-lockup"', HTML)
        self.assertIn('homeLink !== "./index.html"', JS)
        self.assertIn('fr: "✨ Une petite surprise Zyveriq !"', JS)
        self.assertIn("zh:", JS)

    def test_motion_respects_reduced_motion_preference(self):
        self.assertIn("@media (prefers-reduced-motion: reduce)", CSS)
        self.assertIn('"(prefers-reduced-motion: reduce)"', JS)
        self.assertIn("if (!brand) return;", JS)
        self.assertIn("if (!reduceMotion) {", JS)

    def test_scene_stays_responsive(self):
        self.assertIn("@media (max-width: 900px)", CSS)
        self.assertIn("@media (max-width: 560px)", CSS)


if __name__ == "__main__":
    unittest.main()
