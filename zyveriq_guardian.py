"""Règles de sanctions Zyveriq Guardian.

Ce module fournit des règles testables, pas un service de bannissement en production.
Les identifiants d'installation doivent être générés aléatoirement par l'application
et les empreintes HMAC calculées uniquement côté serveur avec un secret privé.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import re
from typing import Literal

BanKind = Literal["warning", "temporary", "permanent"]
ALLOWED_DURATIONS_DAYS = (1, 7, 30, 90, 180, 365, 730, 1095)


@dataclass(frozen=True)
class Sanction:
    kind: BanKind
    reason_code: str
    starts_at: datetime
    ends_at: datetime | None
    review_required: bool = True


def create_sanction(
    reason_code: str,
    *,
    duration_days: int | None,
    now: datetime | None = None,
    permanent: bool = False,
) -> Sanction:
    """Construit une sanction datée; une sanction permanente exige une décision humaine."""
    if not re.fullmatch(r"[a-z][a-z0-9_]{1,63}", reason_code):
        raise ValueError("reason_code invalide")
    start = now or datetime.now(timezone.utc)
    if start.tzinfo is None:
        raise ValueError("now doit inclure un fuseau horaire")
    if permanent:
        if duration_days is not None:
            raise ValueError("Une sanction permanente ne prend pas de durée")
        return Sanction("permanent", reason_code, start, None, True)
    if duration_days is None or duration_days not in ALLOWED_DURATIONS_DAYS:
        raise ValueError("Durée non autorisée")
    return Sanction("temporary", reason_code, start, start + timedelta(days=duration_days), True)


def installation_fingerprint(installation_id: str, server_secret: str) -> str:
    """Empreinte HMAC d'un UUID d'installation aléatoire; jamais un numéro matériel."""
    if len(installation_id) < 20 or len(installation_id) > 128:
        raise ValueError("Identifiant d'installation invalide")
    if len(server_secret) < 32:
        raise ValueError("Le secret serveur doit contenir au moins 32 caractères")
    return hmac.new(
        server_secret.encode("utf-8"),
        installation_id.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def account_email_fingerprint(email: str, server_secret: str) -> str:
    """Empreinte HMAC d'un email normalisé, pour rapprochement limité côté serveur."""
    normalized = email.strip().casefold()
    if "@" not in normalized or len(normalized) > 254:
        raise ValueError("Email invalide")
    if len(server_secret) < 32:
        raise ValueError("Le secret serveur doit contenir au moins 32 caractères")
    return hmac.new(
        server_secret.encode("utf-8"),
        normalized.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def is_sanction_active(sanction: Sanction, at: datetime | None = None) -> bool:
    moment = at or datetime.now(timezone.utc)
    if moment.tzinfo is None:
        raise ValueError("at doit inclure un fuseau horaire")
    return moment >= sanction.starts_at and (
        sanction.ends_at is None or moment < sanction.ends_at
    )
