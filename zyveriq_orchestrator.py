"""Orchestrateur local minimal et sûr pour les tâches Zyveriq.

Ce noyau ne lance pas de shell, n'appelle aucun fournisseur payant et ne donne
aucun accès aux agents externes. Il prépare des tâches structurées et vérifiables.
"""
from __future__ import annotations

from datetime import UTC, datetime
from urllib.parse import urlparse
from typing import Any


MAX_TEXT = 12_000
MAX_SOURCES = 20
ALLOWED_TASKS = {"research_brief", "lesson_outline", "quality_check"}


class TaskValidationError(ValueError):
    """Entrée de tâche invalide."""


def _text(value: Any, field: str, *, required: bool = True) -> str:
    if not isinstance(value, str):
        raise TaskValidationError(f"{field} doit être un texte.")
    value = value.strip()
    if required and not value:
        raise TaskValidationError(f"{field} est obligatoire.")
    if len(value) > MAX_TEXT:
        raise TaskValidationError(f"{field} dépasse la limite autorisée.")
    return value


def validate_sources(sources: Any) -> list[dict[str, str]]:
    """Valide les références fournies ; ne prétend pas vérifier le contenu distant."""
    if not isinstance(sources, list) or len(sources) > MAX_SOURCES:
        raise TaskValidationError("La liste des sources est invalide ou trop longue.")
    cleaned = []
    for index, item in enumerate(sources):
        if not isinstance(item, dict):
            raise TaskValidationError(f"Source {index + 1} invalide.")
        url = _text(item.get("url"), f"sources[{index}].url")
        parsed = urlparse(url)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise TaskValidationError("Chaque source doit être une URL HTTPS valide.")
        title = _text(item.get("title", ""), f"sources[{index}].title")
        publisher = _text(item.get("publisher", "Non précisé"), f"sources[{index}].publisher")
        cleaned.append({"url": url, "title": title, "publisher": publisher})
    return cleaned


def research_brief(payload: dict[str, Any]) -> dict[str, Any]:
    question = _text(payload.get("question"), "question")
    sources = validate_sources(payload.get("sources", []))
    return {
        "task": "research_brief",
        "question": question,
        "sources": sources,
        "source_count": len(sources),
        "verification_status": "references_supplied_not_independently_verified",
        "checklist": [
            "Lire chaque source originale.",
            "Vérifier la date, l'auteur et la méthode.",
            "Comparer les affirmations importantes avec une deuxième source indépendante.",
            "Séparer faits confirmés, hypothèses et points inconnus.",
            "Ne pas publier sans revue humaine.",
        ],
        "created_at": datetime.now(UTC).isoformat(),
    }


def lesson_outline(payload: dict[str, Any]) -> dict[str, Any]:
    topic = _text(payload.get("topic"), "topic")
    level = _text(payload.get("level", "débutant"), "level")
    return {
        "task": "lesson_outline",
        "topic": topic,
        "level": level,
        "sections": [
            {"title": "Objectifs", "activity": "Décrire ce que l'apprenant saura faire."},
            {"title": "Explication", "activity": "Présenter les notions avec des exemples."},
            {"title": "Pratique", "activity": "Proposer un exercice progressif."},
            {"title": "Vérification", "activity": "Ajouter un quiz et expliquer les réponses."},
            {"title": "Sources", "activity": "Lister les références vérifiées par un humain."},
        ],
        "status": "outline_only_not_a_generated_course",
    }


def quality_check(payload: dict[str, Any]) -> dict[str, Any]:
    content = _text(payload.get("content"), "content")
    warnings = []
    if len(content) < 80:
        warnings.append("Texte court : vérifier si le contexte est suffisant.")
    if "http://" in content:
        warnings.append("Une URL HTTP non chiffrée apparaît dans le texte.")
    if not payload.get("sources"):
        warnings.append("Aucune source fournie.")
    return {
        "task": "quality_check",
        "character_count": len(content),
        "warnings": warnings,
        "status": "automated_precheck_requires_human_review",
    }


_HANDLERS = {
    "research_brief": research_brief,
    "lesson_outline": lesson_outline,
    "quality_check": quality_check,
}


def dispatch_task(task: Any) -> dict[str, Any]:
    """Route uniquement vers trois fonctions locales explicitement autorisées."""
    if not isinstance(task, dict):
        raise TaskValidationError("La tâche doit être un objet JSON.")
    kind = task.get("type")
    if kind not in ALLOWED_TASKS:
        raise TaskValidationError("Type de tâche non autorisé.")
    payload = task.get("payload", {})
    if not isinstance(payload, dict):
        raise TaskValidationError("payload doit être un objet JSON.")
    return _HANDLERS[kind](payload)
