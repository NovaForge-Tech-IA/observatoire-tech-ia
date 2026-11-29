import pathlib
import tempfile
import unittest

import outils.convertir_document_markdown as converter


class DocumentConversionValidationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = pathlib.Path(self.temp.name)
        self.output = self.root / "output"

    def tearDown(self):
        self.temp.cleanup()

    def test_rejects_missing_file(self):
        with self.assertRaises(FileNotFoundError):
            converter.convert_document(self.root / "missing.pdf", self.output)

    def test_rejects_unknown_extension_before_importing_converter(self):
        source = self.root / "payload.exe"
        source.write_bytes(b"not a document")
        with self.assertRaisesRegex(ValueError, "Format non autorisé"):
            converter.convert_document(source, self.output)
        self.assertFalse(self.output.exists())

    def test_rejects_empty_file(self):
        source = self.root / "empty.pdf"
        source.write_bytes(b"")
        with self.assertRaisesRegex(ValueError, "vide"):
            converter.convert_document(source, self.output)

    def test_rejects_oversized_file(self):
        source = self.root / "large.pdf"
        with source.open("wb") as handle:
            handle.truncate(converter.MAX_BYTES + 1)
        with self.assertRaisesRegex(ValueError, "20 Mio"):
            converter.convert_document(source, self.output)

    def test_refuses_to_overwrite_existing_markdown(self):
        source = self.root / "report.txt"
        source.write_text("synthetic input", encoding="utf-8")
        self.output.mkdir()
        target = self.output / "report.md"
        target.write_text("keep this", encoding="utf-8")
        with self.assertRaises(FileExistsError):
            converter.convert_document(source, self.output)
        self.assertEqual(target.read_text(encoding="utf-8"), "keep this")


class DocumentConversionExecutionTests(DocumentConversionValidationTests):
    def _install_fake_markitdown(self, convert):
        import sys
        from types import SimpleNamespace
        from unittest.mock import patch

        fake_module = SimpleNamespace(
            MarkItDown=lambda: SimpleNamespace(convert_local=convert)
        )
        patcher = patch.dict(sys.modules, {"markitdown": fake_module})
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_converts_local_document_and_writes_utf8_markdown(self):
        source = self.root / "rapport.txt"
        source.write_text("texte source", encoding="utf-8")
        self._install_fake_markitdown(
            lambda path: type("Result", (), {"markdown": "# Résultat é\u00e9"})()
        )

        target = converter.convert_document(source, self.output)

        self.assertEqual(target.read_text(encoding="utf-8"), "# Résultat é\u00e9")
        self.assertEqual(target.parent, self.output.resolve())

    def test_rejects_empty_extraction_without_creating_output(self):
        source = self.root / "rapport.txt"
        source.write_text("texte source", encoding="utf-8")
        self._install_fake_markitdown(
            lambda path: type("Result", (), {"markdown": "  "})()
        )

        with self.assertRaisesRegex(RuntimeError, "Aucun contenu"):
            converter.convert_document(source, self.output)

        self.assertFalse((self.output / "rapport.md").exists())

    def test_propagates_converter_failure_without_partial_markdown(self):
        source = self.root / "rapport.txt"
        source.write_text("texte source", encoding="utf-8")

        def fail(path):
            raise RuntimeError("conversion impossible")

        self._install_fake_markitdown(fail)
        with self.assertRaisesRegex(RuntimeError, "conversion impossible"):
            converter.convert_document(source, self.output)

        self.assertFalse((self.output / "rapport.md").exists())

    def test_rejects_non_string_markdown_result(self):
        source = self.root / "rapport.txt"
        source.write_text("texte source", encoding="utf-8")
        self._install_fake_markitdown(
            lambda path: type("Result", (), {"markdown": None})()
        )

        with self.assertRaisesRegex(RuntimeError, "Aucun contenu"):
            converter.convert_document(source, self.output)


if __name__ == "__main__":
    unittest.main()
