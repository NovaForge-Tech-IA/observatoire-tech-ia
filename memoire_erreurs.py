"""Mémoire persistante et minimisée des échecs de contrôles Zyveriq.

Ne conserve ni sortie de commande, ni chemin local, ni donnée personnelle, ni secret.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import tempfile
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEFAULT_PATH = ROOT / "data" / "memoire_erreurs.jsonl"
SAFE_NAME = re.compile(r"^[a-zA-Z0-9_.-]{1,80}$")
ALLOWED_STATUS = {"failed", "timeout", "error"}


def _safe_incident(result: dict, now: datetime) -> dict | None:
    name = result.get("name")
    status = result.get("status")
    if not isinstance(name, str) or not SAFE_NAME.fullmatch(name):
        return None
    if status not in ALLOWED_STATUS:
        return None
    code = result.get("return_code")
    if code is not None and (isinstance(code, bool) or not isinstance(code, int)):
        code = None
    signature = f"{name}|{status}|{code}"
    fingerprint = hashlib.sha256(signature.encode("utf-8")).hexdigest()[:20]
    return {
        "fingerprint": fingerprint,
        "check": name,
        "status": status,
        "return_code": code,
        "first_seen": now.isoformat(timespec="seconds"),
        "last_seen": now.isoformat(timespec="seconds"),
        "occurrences": 1,
        "resolution": "open",
    }


def record_failures(results: list[dict], path: Path | str = DEFAULT_PATH,
                    now: datetime | None = None) -> list[dict]:
    """Ajoute/met à jour uniquement des métadonnées sûres pour les contrôles en échec."""
    if not isinstance(results, list):
        raise ValueError("La liste des résultats est invalide.")
    now = now or datetime.now(UTC)
    target = Path(path)
    existing = {}
    if target.exists():
        for line in target.read_text(encoding="utf-8").splitlines():
            try:
                item = json.loads(line)
                if isinstance(item, dict) and isinstance(item.get("fingerprint"), str):
                    existing[item["fingerprint"]] = item
            except json.JSONDecodeError:
                continue

    recorded = []
    for result in results:
        if not isinstance(result, dict):
            continue
        item = _safe_incident(result, now)
        if item is None:
            continue
        previous = existing.get(item["fingerprint"])
        if previous:
            item["first_seen"] = previous.get("first_seen", item["first_seen"])
            item["occurrences"] = min(1000000, int(previous.get("occurrences", 0)) + 1)
        item["last_seen"] = now.isoformat(timespec="seconds")
        existing[item["fingerprint"]] = item
        recorded.append(item)

    if recorded:
        target.parent.mkdir(parents=True, exist_ok=True)
        payload = "".join(json.dumps(value, ensure_ascii=False, sort_keys=True) + "\n"
                          for value in sorted(existing.values(), key=lambda x: x["fingerprint"]))
        fd, temp_name = tempfile.mkstemp(prefix="incident-", dir=target.parent, text=True)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                handle.write(payload)
            os.replace(temp_name, target)
        finally:
            if os.path.exists(temp_name):
                os.unlink(temp_name)
    return recorded


def load_memory(path: Path | str = DEFAULT_PATH) -> list[dict]:
    target = Path(path)
    if not target.exists():
        return []
    entries = []
    for line in target.read_text(encoding="utf-8").splitlines():
        try:
            item = json.loads(line)
            if isinstance(item, dict) and {"fingerprint", "check", "status"} <= item.keys():
                entries.append(item)
        except json.JSONDecodeError:
            continue
    return entries
