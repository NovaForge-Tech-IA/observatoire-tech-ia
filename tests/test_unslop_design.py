import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
SKILL = ROOT / ".agents" / "skills" / "unslop"


class UnslopDesignTests(unittest.TestCase):
    def test_upstream_skill_and_attribution_are_present(self):
        skill = (SKILL / "SKILL.md").read_text(encoding="utf-8")
        license_text = (SKILL / "UPSTREAM-LICENSE.txt").read_text(encoding="utf-8")
        self.assertIn("Damir Sokolovsky", skill)
        self.assertIn("CC-BY-4.0", skill)
        self.assertIn("Creative Commons Attribution 4.0", license_text)

    def test_skill_references_are_resolvable(self):
        skill = (SKILL / "SKILL.md").read_text(encoding="utf-8")
        for relative in (
            "references/signs.md",
            "references/rtl.md",
            "references/tokens.md",
            "references/visuals.md",
            "references/effects.md",
            "references/refs.md",
            "scripts/snapshot.mjs",
            "scripts/story.mjs",
        ):
            self.assertTrue((SKILL / relative).is_file(), relative)
            self.assertIn(relative, skill)

    def test_homepage_loads_unslop_styles_after_its_inline_styles(self):
        html = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertRegex(html, r'<link\s+rel="stylesheet"\s+href="./unslop\.css"\s*/?>')
        self.assertTrue((SITE / "unslop.css").is_file())
        self.assertLess(html.index("</style>"), html.index("./unslop.css"))

    def test_homepage_navigation_uses_ten_consistent_svg_icons(self):
        html = (SITE / "index.html").read_text(encoding="utf-8")
        nav = html.split('<nav class="nav"', 1)[1].split("</nav>", 1)[0]
        self.assertEqual(nav.count("<svg viewBox=\"0 0 24 24\""), 10)
        self.assertNotIn("<i>", nav)

    def test_design_layer_has_keyboard_focus_and_reduced_motion_support(self):
        css = (SITE / "unslop.css").read_text(encoding="utf-8")
        self.assertIn(":focus-visible", css)
        self.assertIn("prefers-reduced-motion: reduce", css)
        self.assertIn("--accent:", css)
        self.assertIn("background: var(--bg)", css)


if __name__ == "__main__":
    unittest.main()
