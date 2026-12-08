import unittest

from translation_quality import validate_translation


class TranslationQualityTests(unittest.TestCase):
    def setUp(self):
        self.original = {
            "theme": "Intelligence artificielle",
            "title": "Une nouvelle mise à jour est annoncée",
            "summary": "Le studio présente une mise à jour qui améliore les performances et corrige plusieurs problèmes signalés par les joueurs.",
            "verdict": "Les changements doivent encore être confirmés dans les notes officielles.",
            "tip": "Consultez les notes de version avant d'installer la mise à jour.",
            "ai_notice": "Texte traduit automatiquement et vérifié par un contrôle linguistique hors ligne.",
        }

    def test_accepts_english_translation(self):
        translated = {
            "theme": "Artificial intelligence",
            "title": "A new update has been announced",
            "summary": "The studio presents an update that improves performance and fixes several issues reported by players.",
            "verdict": "The changes still need to be confirmed in the official patch notes.",
            "tip": "Read the release notes before installing the update.",
            "ai_notice": "Automatically translated text checked by an offline language validation.",
        }
        self.assertEqual(validate_translation(self.original, translated, "en"), [])

    def test_accepts_chinese_translation_without_spaces(self):
        translated = {
            "theme": "人工智能",
            "title": "一项新的更新已经公布",
            "summary": "该工作室推出了一项更新，提升了性能，并修复了玩家报告的多个问题。",
            "verdict": "这些变化仍需通过官方补丁说明确认。",
            "tip": "安装更新前，请先阅读版本说明。",
            "ai_notice": "自动翻译文本，并经过离线语言检查。",
        }
        self.assertEqual(validate_translation(self.original, translated, "zh"), [])

    def test_rejects_text_left_in_french(self):
        self.assertIn(
            "texte identique à la source française",
            validate_translation(self.original, self.original, "en"),
        )

    def test_rejects_wrong_target_language(self):
        translated = {
            "theme": "Inteligencia artificial",
            "title": "Se anuncia una nueva actualización",
            "summary": "El estudio presenta una actualización que mejora el rendimiento y corrige varios problemas comunicados por los jugadores.",
            "verdict": "Los cambios todavía deben confirmarse en las notas oficiales.",
            "tip": "Consulta las notas de la versión antes de instalar la actualización.",
            "ai_notice": "Texto traducido automáticamente y comprobado mediante validación lingüística sin conexión.",
        }
        self.assertTrue(validate_translation(self.original, translated, "de"))

    def test_rejects_missing_field(self):
        translated = {
            "theme": "Artificial intelligence",
            "title": "A new update has been announced",
            "summary": "",
            "verdict": "The changes need confirmation in official notes.",
            "tip": "Read the release notes.",
            "ai_notice": "Automatically translated text.",
        }
        self.assertTrue(any("summary: traduction absente" in issue
                            for issue in validate_translation(self.original, translated, "en")))

    def test_rejects_unknown_language_code(self):
        self.assertIn(
            "langue cible non prise en charge",
            validate_translation(self.original, self.original, "it"),
        )


if __name__ == "__main__":
    unittest.main()
