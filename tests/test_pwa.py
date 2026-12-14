import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"


class ProgressiveWebAppTests(unittest.TestCase):
    def test_virtual_city_is_not_part_of_the_public_product(self):
        home = (SITE / "index.html").read_text(encoding="utf-8")
        dashboard = (SITE / "espace.html").read_text(encoding="utf-8")
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        self.assertFalse((SITE / "ville.html").exists())
        self.assertNotIn("./ville.html", home)
        self.assertNotIn("cityNav", home)
        self.assertNotIn("./ville.html", dashboard)
        self.assertNotIn("Ville virtuelle", dashboard)
        self.assertNotIn("./ville.html", worker)
        self.assertIn('const CACHE_NAME = "zyveriq-public-v21"', worker)

    def test_homepage_has_real_account_community_and_challenge_actions(self):
        home = (SITE / "index.html").read_text(encoding="utf-8")
        account = (SITE / "compte.html").read_text(encoding="utf-8")
        community = (SITE / "communaute.html").read_text(encoding="utf-8")
        self.assertIn('href="./compte.html" data-i18n="createAccount"', home)
        self.assertIn('href="./communaute.html" data-i18n="openCommunity"', home)
        self.assertIn('href="#challenges" data-i18n="openChallenges"', home)
        self.assertIn('id="sign-up"', account)
        self.assertIn('firstScreen:"register"', account)
        self.assertIn('id="profile-form"', community)
        self.assertIn('id="club-form"', community)
        self.assertIn('id="report-form"', community)

    def test_account_page_shows_only_the_current_auth_state(self):
        account = (SITE / "compte.html").read_text(encoding="utf-8")
        self.assertIn('id="zone-chargement"', account)
        self.assertIn('id="zone-connexion" class="state-panel" hidden', account)
        self.assertIn('id="zone-connecte" class="state-panel" hidden', account)
        self.assertIn('id="zone-erreur" class="state-panel" hidden', account)
        self.assertIn('firstScreen:"register"', account)
        self.assertIn("getSafeReturnTarget()", account)
        self.assertIn("target.origin===location.origin", account)

    def test_required_legal_and_safety_pages_are_linked_and_precached(self):
        required = (
            "confidentialite.html",
            "conditions.html",
            "regles-communaute.html",
            "securite.html",
        )
        home = (SITE / "index.html").read_text(encoding="utf-8")
        account = (SITE / "compte.html").read_text(encoding="utf-8")
        community = (SITE / "communaute.html").read_text(encoding="utf-8")
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        for filename in required:
            self.assertTrue((SITE / filename).is_file(), filename)
            self.assertIn("./" + filename, home)
            self.assertIn("./" + filename, account)
            self.assertIn("./" + filename, community)
            self.assertIn('"./' + filename + '"', worker)
        privacy = (SITE / "confidentialite.html").read_text(encoding="utf-8")
        terms = (SITE / "conditions.html").read_text(encoding="utf-8")
        rules = (SITE / "regles-communaute.html").read_text(encoding="utf-8")
        safety = (SITE / "securite.html").read_text(encoding="utf-8")
        self.assertIn("DOCUMENT DE PRÉPARATION", privacy)
        self.assertIn("BROUILLON — NE PAS CONSIDÉRER COMME UNE NOTICE FINALE", privacy)
        self.assertIn("ne constitue pas encore un contrat", terms)
        self.assertIn("harcèlement", rules)
        safety_text = " ".join(re.sub(r"<[^>]+>", " ", safety).split())
        self.assertIn("ne sont pas encore disponibles", safety_text)

    def test_manifest_is_valid_and_scoped_to_site(self):
        manifest = json.loads(
            (SITE / "manifest.webmanifest").read_text(encoding="utf-8")
        )
        self.assertEqual(manifest["start_url"], "./")
        self.assertEqual(manifest["scope"], "./")
        self.assertEqual(manifest["short_name"], "Zyveriq")
        self.assertEqual(manifest["display"], "standalone")
        self.assertTrue((SITE / manifest["icons"][0]["src"]).is_file())

    def test_manifest_declares_installable_icon_sizes(self):
        manifest = json.loads(
            (SITE / "manifest.webmanifest").read_text(encoding="utf-8")
        )
        sizes = {size for icon in manifest["icons"] for size in icon["sizes"].split()}
        self.assertIn("192x192", sizes)
        self.assertIn("512x512", sizes)
        for icon in manifest["icons"]:
            self.assertTrue((SITE / icon["src"]).is_file())

    def test_homepage_offers_multilingual_pwa_install(self):
        html = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="install-app"', html)
        self.assertIn('data-i18n="installApp"', html)
        self.assertIn("beforeinstallprompt", html)
        self.assertIn("appinstalled", html)
        for label in (
            "Installer l’application",
            "Install app",
            "Instalar la aplicación",
            "App installieren",
            "Instalar aplicação",
            "تثبيت التطبيق",
            "安装应用",
        ):
            self.assertIn(label, html)
        self.assertIn("Sur l’écran d’accueil", html)
        compact = re.sub(r"\s+", "", html)
        self.assertIn(".install-app[hidden]{display:none!important;}", compact)

    def test_homepage_registers_service_worker_and_manifest(self):
        html = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn('rel="manifest" href="./manifest.webmanifest"', html)
        self.assertIn(
            'navigator.serviceWorker.register("./sw.js"',
            re.sub(r"\s+", "", html),
        )
        self.assertIn('location.protocol === "https:"', html)
        self.assertIn('"127.0.0.1"', html)

    def test_service_worker_only_caches_same_origin_get_requests(self):
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        self.assertIn('request.method !== "GET"', worker)
        self.assertIn("new URL(request.url).origin !== self.location.origin", worker)
        self.assertIn('request.mode === "navigate"', worker)
        self.assertIn('caches.match("./offline.html")', worker)
        self.assertIn('name.startsWith("nexora-public-")', worker)
        self.assertIn('"./articles.json"', worker)
        self.assertIn('"./atelier.html"', worker)
        self.assertIn('".mp3", ".mp4", ".webm", ".m4a", ".ogg", ".wav"', worker)
        self.assertIn("Ne pas mettre en cache les médias lourds", worker)

    def test_media_range_requests_bypass_cache_api(self):
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        self.assertIn('request.headers.has("range")', worker)
        self.assertIn("event.respondWith(fetch(request))", worker)
        self.assertIn("Cache API ne peut pas les stocker", worker)

    def test_homepage_links_to_the_translated_project_workshop(self):
        home = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="./atelier.html"', home)
        for label in (
            "Atelier",
            "Workshop",
            "Taller",
            "Werkstatt",
            "Oficina",
            "ورشة الإنشاء",
            "创作工坊",
        ):
            self.assertIn(label, home)

    def test_browser_project_workshop_exists_and_builds_zip_locally(self):
        page = (SITE / "atelier.html").read_text(encoding="utf-8")
        self.assertIn("function makeZip(files)", page)
        self.assertIn("new Blob([bytes]", page)
        self.assertIn("window.__nexoraLastZipBytes", page)
        self.assertNotIn("fetch(", page)
        self.assertNotIn("XMLHttpRequest", page)

    def test_browser_workshop_offers_all_eight_project_templates(self):
        page = (SITE / "atelier.html").read_text(encoding="utf-8")
        for template in (
            "site",
            "webapp",
            "jeu-web",
            "godot-2d",
            "godot-3d",
            "unity-3d",
            "logiciel-python",
            "video",
            "audio",
        ):
            self.assertIn(f'["{template}"', page)

    def test_browser_workshop_unity_template_contains_project_files(self):
        page = (SITE / "atelier.html").read_text(encoding="utf-8")
        self.assertIn('"unity-3d":{', page)
        self.assertIn("ProjectSettings/ProjectVersion.txt", page)
        self.assertIn("Assets/Scripts/PlayerController.cs", page)
        self.assertIn("m_EditorVersion: 2022.3.20f1", page)

    def test_browser_workshop_supports_seven_languages_and_rejects_bad_names(self):
        page = (SITE / "atelier.html").read_text(encoding="utf-8")
        for language in ("fr", "en", "es", "de", "pt", "ar", "zh"):
            self.assertIn(f"{language}:{{", page)
        self.assertIn(r"^[A-Za-z][A-Za-z0-9_-]{1,49}$", page)
        self.assertIn('lang==="ar"?"rtl":"ltr"', page)

    def test_browser_workshop_embedded_templates_do_not_close_outer_script(self):
        page = (SITE / "atelier.html").read_text(encoding="utf-8")
        self.assertIn("<\\/script>", page)
        self.assertNotIn('src="app.js"></script>', page)
        self.assertNotIn('src="game.js" defer></script>', page)

    def test_offline_page_exists_and_does_not_claim_live_data(self):
        page = (SITE / "offline.html").read_text(encoding="utf-8")
        self.assertIn("MODE HORS LIGNE", page)
        self.assertIn("pas encore enregistrée", page)

    def test_account_page_uses_logto_and_is_part_of_the_pwa(self):
        page = (SITE / "compte.html").read_text(encoding="utf-8")
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        navigation = (SITE / "navigation.js").read_text(encoding="utf-8")
        self.assertIn("@logto/browser@3.1.2/+esm", page)
        self.assertIn("handleSignInCallback", page)
        self.assertIn("client.signIn(redirectUri)", page)
        self.assertIn('id="sign-up"', page)
        self.assertIn('firstScreen:"register"', page)
        self.assertIn("client.signOut(homeUri)", page)
        self.assertIn("client.getAccessToken", page)
        self.assertIn("resources:", page)
        self.assertIn('"./compte.html"', worker)
        self.assertIn('"./compte.html"', navigation)
        self.assertIn("repeat(7,minmax(0,1fr))", navigation)
        self.assertIn("./communaute.html", navigation)
        self.assertIn("./communaute.html", worker)

    def test_community_page_connects_real_account_challenges_and_clubs_api(self):
        page = (SITE / "communaute.html").read_text(encoding="utf-8")
        self.assertIn("client.getAccessToken(RESOURCE)", page)
        self.assertIn("/v1/me", page)
        self.assertIn("/v1/challenges", page)
        self.assertIn("/v1/submissions/me", page)
        self.assertIn("/v1/clubs", page)
        self.assertIn("/v1/leaderboard", page)
        self.assertIn("/v1/reports", page)
        self.assertIn("Envoyer pour validation", page)
        self.assertIn("Créer le club", page)

    def test_account_is_required_before_all_application_pages(self):
        protected = (
            "index.html",
            "atelier.html",
            "editeur.html",
            "espace.html",
            "methode.html",
            "communaute.html",
        )
        for filename in protected:
            page = (SITE / filename).read_text(encoding="utf-8")
            self.assertIn('src="./auth-guard.js"', page, filename)
        account = (SITE / "compte.html").read_text(encoding="utf-8")
        offline = (SITE / "offline.html").read_text(encoding="utf-8")
        self.assertNotIn('src="./auth-guard.js"', account)
        self.assertNotIn('src="./auth-guard.js"', offline)
        guard = (SITE / "auth-guard.js").read_text(encoding="utf-8")
        self.assertIn("client.isAuthenticated()", guard)
        self.assertIn('accountPage.searchParams.set("returnTo", requestedPath)', guard)
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        self.assertIn('"./auth-guard.js"', worker)
        self.assertIn('const CACHE_NAME = "zyveriq-public-v21"', worker)

    def test_functioning_page_is_precached_and_privacy_review_cycle_is_declared(self):
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        privacy = (SITE / "confidentialite.html").read_text(encoding="utf-8")
        functioning = (SITE / "fonctionnement.html").read_text(encoding="utf-8")
        self.assertIn('"./fonctionnement.html"', worker)
        self.assertIn("tous les cinq mois", privacy)
        self.assertIn("tous les cinq mois", privacy)
        self.assertIn("pays ou une région", privacy)
        self.assertIn("ne garantit pas une conformité mondiale", privacy)
        self.assertIn("n’est pas encore disponible", functioning)

    def test_public_homepage_status_and_canonical_url_are_current(self):
        home = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("VERSION ALPHA · EN DÉVELOPPEMENT", home)
        self.assertIn("SITE PUBLIC · MÉDIAS EN LIGNE", home)
        self.assertIn(
            'rel="canonical"href="https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html"',
            re.sub(r"\s+", "", home),
        )

    def test_safety_page_explains_human_review_and_region_estimate_limits(self):
        safety = (SITE / "securite.html").read_text(encoding="utf-8")
        safety_text = " ".join(re.sub(r"<[^>]+>", " ", safety).split())
        self.assertIn("examine le contexte", safety_text)
        self.assertIn(
            "ne s’agit pas d’une détection automatique du contenu", safety_text
        )
        self.assertIn("ne demande pas le GPS", safety_text)
        self.assertIn("VPN", safety)

    def test_member_blocking_is_available_and_privately_managed(self):
        page = (SITE / "communaute.html").read_text(encoding="utf-8")
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        self.assertIn('id="block-form"', page)
        self.assertIn('id="block-list"', page)
        self.assertIn("/v1/blocks", page)
        self.assertIn("Connecte-toi pour consulter le classement", page)
        self.assertNotIn("Le classement public reste consultable", page)
        safety = (SITE / "securite.html").read_text(encoding="utf-8")
        safety_text = " ".join(re.sub(r"<[^>]+>", " ", safety).split())
        self.assertIn("disponible par pseudonyme dans l’espace communauté", safety_text)
        self.assertIn("ne filtre pas encore les publications", safety_text)
        self.assertIn("zyveriq-public-v21", worker)

    def test_region_preferences_offer_ten_languages_and_no_gps(self):
        page = (SITE / "region.html").read_text(encoding="utf-8")
        home = (SITE / "index.html").read_text(encoding="utf-8")
        worker = (SITE / "sw.js").read_text(encoding="utf-8")
        for language in (
            "fr",
            "en",
            "es",
            "de",
            "pt",
            "ar",
            "zh",
            "ja",
            "ko",
            "hi",
        ):
            self.assertIn(f'value="{language}"', page)
        self.assertIn("/v1/region", page)
        self.assertNotIn("getCurrentPosition", page)
        self.assertIn("ne demande pas le GPS", page)
        self.assertIn('href="./region.html"', home)
        self.assertIn('"./region.html"', worker)
        self.assertIn("zyveriq-public-v21", worker)


if __name__ == "__main__":
    unittest.main()
