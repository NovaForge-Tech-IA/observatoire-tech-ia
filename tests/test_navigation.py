import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
PAGES = (
    "index.html",
    "atelier.html",
    "espace.html",
    "documentaire-test.html",
    "editeur.html",
    "methode.html",
)


class PersistentNavigationTests(unittest.TestCase):
    def test_primary_pages_load_persistent_bottom_navigation(self):
        for page in PAGES:
            source = (SITE / page).read_text(encoding="utf-8")
            with self.subTest(page=page):
                self.assertIn('./navigation.js', source)

    def test_navigation_has_accessible_fixed_bottom_dock(self):
        source = (SITE / "navigation.js").read_text(encoding="utf-8")
        for expected in (
            'position:fixed',
            'aria-label',
            'safe-area-inset-bottom',
            'prefers-reduced-motion',
        ):
            with self.subTest(expected=expected):
                self.assertIn(expected, source)

    def test_navigation_targets_real_site_destinations(self):
        source = (SITE / "navigation.js").read_text(encoding="utf-8")
        for destination in (
            '#accueil',
            '#publications',
            '#challenges',
            './atelier.html',
            './espace.html',
        ):
            with self.subTest(destination=destination):
                self.assertIn(destination, source)
