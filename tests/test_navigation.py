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


def test_primary_pages_load_persistent_bottom_navigation():
    for page in PAGES:
        source = (SITE / page).read_text(encoding="utf-8")
        assert './navigation.js' in source, page


def test_navigation_has_accessible_fixed_bottom_dock():
    source = (SITE / "navigation.js").read_text(encoding="utf-8")
    for expected in (
        'position:fixed',
        'aria-label',
        'safe-area-inset-bottom',
        'prefers-reduced-motion',
    ):
        assert expected in source


def test_navigation_targets_real_site_destinations():
    source = (SITE / "navigation.js").read_text(encoding="utf-8")
    for destination in (
        '#accueil',
        '#publications',
        '#challenges',
        './atelier.html',
        './espace.html',
    ):
        assert destination in source
