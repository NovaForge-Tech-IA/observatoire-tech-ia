import re
import unittest

from scripts.check_live_site import safe_article_audio_path


class SafeArticleAudioPathTests(unittest.TestCase):
    def test_accepts_simple_audio_filenames(self):
        self.assertEqual(
            safe_article_audio_path("audio/article-en.mp3"),
            "site/audio/article-en.mp3",
        )

    def test_rejects_external_or_traversal_paths(self):
        for value in (
            "https://evil.example/audio.mp3",
            "audio/../secret.mp3",
            "audio/subfolder/file.mp3",
            r"audio\\..\\secret.mp3",
            "audio/file.mp3?download=1",
            "site/audio/file.mp3",
        ):
            with self.subTest(value=value):
                self.assertIsNone(safe_article_audio_path(value))

    def test_rejects_non_string_values(self):
        for value in (None, 0, [], {}):
            with self.subTest(value=value):
                self.assertIsNone(safe_article_audio_path(value))


if __name__ == "__main__":
    unittest.main()


class PublicChallengeRegressionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from pathlib import Path

        cls.html = (
            Path(__file__).resolve().parents[1] / "site" / "index.html"
        ).read_text(encoding="utf-8")
        cls.compact = re.sub(r"\s+", "", cls.html)

    def test_six_challenges_have_unique_buttons_and_content_ids(self):
        self.assertEqual(self.html.count('data-challenge-index="'), 6)
        for index in range(6):
            self.assertIn(f'data-challenge-index="{index}"', self.html)
            self.assertIn(f'id="challenge-task-{index}"', self.html)
            self.assertIn(f'id="challenge-desc-{index}"', self.html)

    def test_challenge_points_total_one_hundred(self):
        start = self.compact.index("constchallengePoints=[") + len(
            "constchallengePoints=["
        )
        end = self.compact.index("];", start)
        points = [int(value.strip()) for value in self.compact[start:end].split(",")]
        self.assertEqual(len(points), 6)
        self.assertEqual(sum(points), 100)

    def test_all_seven_languages_define_six_challenge_tasks(self):
        start = self.compact.index("constchallengeUi={") + len("constchallengeUi={")
        end = self.compact.index("};", start)
        block = self.compact[start:end]
        for language in ("fr", "en", "es", "de", "pt", "ar", "zh"):
            self.assertIn(f"{language}:{{", block)
        self.assertEqual(block.count(",tasks:["), 7)
        self.assertEqual(block.count("extraTasks:["), 7)

    def test_progress_is_local_and_reset_clears_all_six(self):
        self.assertIn('localStorage.setItem("nexora-challenges-v1"', self.compact)
        self.assertIn(
            "letchallengeState=[false,false,false,false,false,false]", self.compact
        )
        self.assertIn("challengeState=Array(6).fill(false)", self.compact)
        self.assertIn("cen'estpasunclassementmondial", self.compact)

    def test_challenge_backup_is_versioned_and_validated(self):
        self.assertIn("version:1,completed:[...challengeState]", self.compact)
        self.assertIn("data.version!==1", self.compact)
        self.assertIn("data.completed.length!==6", self.compact)
        self.assertIn('typeofvalue==="boolean"', self.compact)
        self.assertIn("file.size>8192", self.compact)

    def test_challenge_backup_controls_are_translated_in_seven_languages(self):
        self.assertIn('id="challenge-export"', self.html)
        self.assertIn('id="challenge-import-file"', self.html)
        start = self.compact.index("constchallengeUi={")
        end = self.compact.index("constchallengePoints", start)
        block = self.compact[start:end]
        self.assertEqual(block.count('export:"'), 7)
        self.assertEqual(block.count('import:"'), 7)

    def test_live_translation_coverage_counts_text_and_audio_for_six_languages(self):
        self.assertIn('id="translation-coverage"', self.html)
        self.assertIn(
            'consttranslationLanguages=["en","es","de","pt","ar","zh"]', self.compact
        )
        self.assertIn('["title","summary","verdict","tip","audio_url"]', self.compact)
        self.assertIn("coverageLabel:", self.html)

