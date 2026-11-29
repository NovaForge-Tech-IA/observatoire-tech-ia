#!/usr/bin/env python3
"""Convertit un document local en Markdown pour le laboratoire Zyveriq.

Ce script n'expose aucun serveur et n'envoie pas les fichiers vers une API.
Les fichiers convertis sont écrits dans .laboratoire_prive/markdown (ignoré par Git).
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ALLOWED_SUFFIXES = {
    ".pdf", ".docx", ".pptx", ".xlsx", ".html", ".htm",
    ".csv", ".json", ".xml", ".txt", ".md", ".epub",
    ".png", ".jpg", ".jpeg", ".tif", ".tiff",
}
MAX_BYTES = 20 * 1024 * 1024


def convert_document(source: Path, output_dir: Path) -> Path:
    source = source.expanduser().resolve(strict=True)
    if not source.is_file():
        raise ValueError("Le chemin indiqué n'est pas un fichier ordinaire.")
    if source.suffix.lower() not in ALLOWED_SUFFIXES:
        raise ValueError(f"Format non autorisé : {source.suffix or '(sans extension)'}")
    if source.stat().st_size > MAX_BYTES:
        raise ValueError("Fichier trop volumineux : limite fixée à 20 Mio.")
    if source.stat().st_size == 0:
        raise ValueError("Le fichier est vide.")

    # Import tardif : les dépendances facultatives ne sont requises qu'à l'usage.
    try:
        from markitdown import MarkItDown
    except ImportError as exc:
        raise RuntimeError(
            "MarkItDown absent. Installez-le avec : "
            "python -m pip install -r requirements-documents.txt"
        ) from exc

    output_dir.mkdir(parents=True, exist_ok=True)
    output_root = output_dir.resolve()
    target = (output_root / f"{source.stem}.md").resolve()
    if target.parent != output_root:
        raise ValueError("Chemin de sortie invalide.")

    converter = MarkItDown()
    # convert_local limite l'entrée à un fichier local : aucune URL distante.
    result = converter.convert_local(str(source))
    markdown = getattr(result, "markdown", None)
    if not isinstance(markdown, str) or not markdown.strip():
        raise RuntimeError("Aucun contenu Markdown exploitable n'a été extrait.")

    target.write_text(markdown, encoding="utf-8")
    return target


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Convertir un document local en Markdown pour Zyveriq."
    )
    parser.add_argument("fichier", type=Path, help="Chemin du document local")
    parser.add_argument(
        "--sortie",
        type=Path,
        default=Path(".laboratoire_prive/markdown"),
        help="Dossier local de sortie (défaut : .laboratoire_prive/markdown)",
    )
    args = parser.parse_args()
    try:
        destination = convert_document(args.fichier, args.sortie)
    except Exception as exc:
        print(f"Échec de conversion : {exc}", file=sys.stderr)
        return 1
    print(f"Document converti : {destination}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
