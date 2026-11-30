import unittest

from tts_utils import decouper_texte_narration


class DocumentaryTtsChunkTests(unittest.TestCase):
    def test_splits_long_narration_into_bounded_chunks(self):
        text = " ".join(f"mot{index}" for index in range(2500))
        chunks = decouper_texte_narration(text, max_chars=500)
        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(len(chunk) <= 500 for chunk in chunks))
        self.assertEqual(" ".join(chunks), text)

    def test_keeps_short_narration_in_one_chunk(self):
        text = "Une narration courte et naturelle."
        self.assertEqual(decouper_texte_narration(text), [text])

    def test_empty_narration_returns_no_chunks(self):
        self.assertEqual(decouper_texte_narration("   "), [])

    def test_normalizes_repeated_whitespace_without_losing_words(self):
        self.assertEqual(decouper_texte_narration("alpha   beta\\n gamma"), ["alpha beta gamma"])

    def test_does_not_split_words_between_chunks(self):
        chunks = decouper_texte_narration("alpha beta gamma delta", max_chars=10)
        self.assertEqual(chunks, ["alpha beta", "gamma", "delta"])


if __name__ == "__main__":
    unittest.main()
