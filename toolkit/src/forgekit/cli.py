"""Command-line interface for safe, read-only repository checks."""
from __future__ import annotations

import argparse
import re
import sys
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

SKIP_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules", ".tox"}
SECRET_PATTERNS = [
    re.compile(r"""(?i)(api[_-]?key|secret|token|password)\s*[:=]\s*['"][^'"]{8,}['"]"""),
    re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}"),
    re.compile(r"(?i)-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----"),
]
# Split literal so ForgeKit does not flag its own detector source.
HONEYTOKEN_MARKER = "[LEURRE DE SÉCURITÉ" + " - NE PAS UTILISER]"


def files_under(root: Path):
    for path in root.rglob("*"):
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        if path.is_file():
            yield path


def inspect(root: Path) -> dict:
    files = list(files_under(root))
    extensions = Counter(p.suffix.lower() or "[sans extension]" for p in files)
    largest = sorted(((p.stat().st_size, p) for p in files), reverse=True)[:10]
    return {
        "file_count": len(files),
        "total_bytes": sum(p.stat().st_size for p in files),
        "extensions": extensions,
        "largest": largest,
    }


def check(root: Path) -> list[tuple[str, str, int]]:
    findings = []
    for path in files_under(root):
        if path.stat().st_size > 1_000_000:
            continue
        try:
            content = path.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        honeytoken_reported = False
        for number, line in enumerate(content.splitlines(), start=1):
            if "TODO" in line or "FIXME" in line:
                findings.append((str(path), "TODO/FIXME à examiner", number))
            if HONEYTOKEN_MARKER in line and not honeytoken_reported:
                findings.append((str(path), "Honeytoken détecté — leurre volontaire à tracer", number))
                honeytoken_reported = True
            if any(pattern.search(line) for pattern in SECRET_PATTERNS):
                findings.append((str(path), "Motif ressemblant à un secret — vérifier", number))
    return findings


def make_report(root: Path) -> str:
    data = inspect(root)
    findings = check(root)
    lines = [
        "# Rapport ForgeKit",
        "",
        f"- Dossier audité : {root.resolve()}",
        f"- Date UTC : {datetime.now(UTC).isoformat()}",
        f"- Fichiers : {data['file_count']}",
        f"- Taille totale : {data['total_bytes']} octets",
        "",
        "## Extensions",
    ]
    lines.extend(f"- {ext} : {count}" for ext, count in data["extensions"].most_common())
    lines.extend(["", "## Fichiers les plus volumineux"])
    lines.extend(f"- {size} octets — {path}" for size, path in data["largest"])
    lines.extend(["", "## Alertes à vérifier"])
    if findings:
        lines.extend(f"- {path}:{line} — {label}" for path, label, line in findings)
    else:
        lines.append("- Aucune alerte heuristique détectée.")
    lines.extend([
        "",
        "> Analyse indicative : faux positifs et problèmes non détectés sont possibles. Une revue humaine reste obligatoire.",
        "",
    ])
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="forgekit", description="Audit local en lecture seule")
    sub = parser.add_subparsers(dest="command", required=True)
    for name in ("inspect", "check", "report"):
        cmd = sub.add_parser(name)
        cmd.add_argument("directory", type=Path)
        if name == "report":
            cmd.add_argument("--output", type=Path, default=Path("reports/forgekit-audit.md"))
    args = parser.parse_args(argv)
    root = args.directory.resolve()
    if not root.is_dir():
        print(f"Dossier introuvable : {root}", file=sys.stderr)
        return 2
    if args.command == "inspect":
        data = inspect(root)
        print(f"Fichiers : {data['file_count']} | Taille : {data['total_bytes']} octets")
        for ext, count in data["extensions"].most_common():
            print(f"{ext}: {count}")
    elif args.command == "check":
        findings = check(root)
        for path, label, line in findings:
            print(f"{path}:{line}: {label}")
        print(f"{len(findings)} alerte(s) à vérifier.")
    else:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(make_report(root), encoding="utf-8")
        print(f"Rapport créé : {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
