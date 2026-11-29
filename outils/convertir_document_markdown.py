"""Convertit un document local en Markdown pour le laboratoire Zyveriq."""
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
    size = source.stat().st_size
    if size > MAX_BYTES:
        raise ValueError("Fichier trop volumineux : limite fixée à 20 Mio.")
    if size == 0:
        raise ValueError("Le fichier est vide.")

    output_dir.mkdir(parents=True, exist_ok=True)
    output_root = output_dir.resolve()
    target = (output_root / f"{source.stem}.md").resolve()
    if target.parent != output_root:
        raise ValueError("Chemin de sortie invalide.")
    if target.exists():
        raise FileExistsError("Un fichier de sortie portant ce nom existe déjà.")

    try:
        from markitdown import MarkItDown
    except ImportError as exc:
        raise RuntimeError(
            "MarkItDown absent. Installez-le avec : "
            "python -m pip install -r requirements-documents.txt"
        ) from exc

    result = MarkItDown().convert_local(str(source))
    markdown = getattr(result, "markdown", None)
    if not isinstance(markdown, str) or not markdown.strip():
        raise RuntimeError("Aucun contenu Markdown exploitable n'a été extrait.")

    # Création exclusive : ne jamais écraser un fichier créé entre le contrôle et l'écriture.
    with target.open("x", encoding="utf-8") as output:
        output.write(markdown)
    return target


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Convertir un document local en Markdown pour Zyveriq."
    )
    parser.add_argument("fichier", type=Path, help="Chemin du document local")
    parser.add_argument(
        "--sortie", type=Path, default=Path(".laboratoire_prive/markdown"),
        help="Dossier local de sortie",
    )
    args = parser.parse_args()
    try:
        destination = convert_document(args.fichier, args.sortie)
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"Échec de conversion : {exc}", file=sys.stderr)
        return 1
    print(f"Document converti : {destination}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
