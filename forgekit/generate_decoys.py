"""Generate clearly marked, entirely fictional honeytoken documents.

These files contain no credentials and must never be used for configuration.
"""
from __future__ import annotations

import argparse
from pathlib import Path

MARKER = "[LEURRE DE SÉCURITÉ" + " - NE PAS UTILISER]"


def generate_decoys(output_dir: Path) -> list[Path]:
    output_dir.mkdir(parents=True, exist_ok=True)
    documents = {
        "decoy-config.txt": [
            "Configuration fictive de démonstration",
            "service_name=zyveriq-decoy.invalid",
            "api_endpoint=https://example.invalid/api",
            "account=demo-user-not-real",
            "credential=FAKE-NOT-A-SECRET-000000",
            "network=192.0.2.44",
            "contact=security@example.invalid",
        ],
        "internal-decoy-note.txt": [
            "Note interne fictive pour test de détection",
            "Projet=ZYVERIQ-DECOY",
            "Responsable=Personnage fictif",
            "Action=Vérifier le déclenchement des alertes ForgeKit",
            "Document=Sans donnée réelle ni accès opérationnel",
            "Environnement=example.invalid uniquement",
        ],
    }
    created: list[Path] = []
    for filename, lines in documents.items():
        target = output_dir / filename
        target.write_text(
            "\n".join(f"{MARKER} {line}" for line in lines) + "\n",
            encoding="utf-8",
        )
        created.append(target)
    return created


def main() -> int:
    parser = argparse.ArgumentParser(description="Génère deux documents leurres fictifs.")
    parser.add_argument(
        "output",
        nargs="?",
        type=Path,
        default=Path(__file__).parent / "generated_decoys",
    )
    args = parser.parse_args()
    for path in generate_decoys(args.output):
        print(f"Leurre créé : {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
