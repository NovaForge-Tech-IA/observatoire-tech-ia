"""Contrôles linguistiques hors ligne pour les traductions éditoriales.

La détection de langue utilise des modèles locaux Lingua. Aucun texte n'est
envoyé à un service tiers. La grammaire n'est pas déclarée vérifiée par ce module.
"""
from __future__ import annotations

from functools import lru_cache

from lingua import Language, LanguageDetectorBuilder

LANGUAGE_CODES = {
    "en": Language.ENGLISH,
    "es": Language.SPANISH,
    "de": Language.GERMAN,
    "pt": Language.PORTUGUESE,
    "ar": Language.ARABIC,
    "zh": Language.CHINESE,
}
FIELD_NAMES = ("theme", "title", "summary", "verdict", "tip", "ai_notice")


@lru_cache(maxsize=1)
def _detector():
    # Le français est inclus pour détecter les champs laissés accidentellement
    # dans la langue source plutôt que de les classer comme une autre langue.
    languages = [Language.FRENCH, *LANGUAGE_CODES.values()]
    return LanguageDetectorBuilder.from_languages(*languages).build()


def validate_translation(original: dict, translated: dict, language: str) -> list[str]:
    """Retourne les défauts bloquants d'une traduction, sans corriger son texte."""
    if language not in LANGUAGE_CODES:
        return ["langue cible non prise en charge"]
    if not isinstance(original, dict) or not isinstance(translated, dict):
        return ["structure de traduction invalide"]

    issues = []
    for field in FIELD_NAMES:
        source = original.get(field)
        target = translated.get(field)
        if not isinstance(source, str) or not source.strip():
            issues.append(f"{field}: texte source absent")
        if not isinstance(target, str) or not target.strip():
            issues.append(f"{field}: traduction absente")
        elif len(target.strip()) > (1200 if field == "summary" else 500):
            issues.append(f"{field}: texte trop long")
    if issues:
        return issues

    source_text = " ".join(original[field].strip() for field in FIELD_NAMES)
    target_text = " ".join(translated[field].strip() for field in FIELD_NAMES)
    if target_text.casefold() == source_text.casefold():
        return ["texte identique à la source française"]

    detected = _detector().detect_language_of(target_text)
    expected = LANGUAGE_CODES[language]
    if detected is None:
        issues.append("langue impossible à identifier avec suffisamment de confiance")
    elif detected == Language.FRENCH:
        issues.append("texte détecté en français : traduction probablement non effectuée")
    elif detected != expected:
        issues.append(
            f"langue détectée {detected.iso_code_639_1.name.lower()} au lieu de {language}"
        )

    # Le chinois ne sépare généralement pas les mots par des espaces.
    # Pour cette langue, comparer les caractères non blancs plutôt que les tokens
    # séparés par espaces, sinon toute traduction correcte est considérée comme 1 mot.
    if language == "zh":
        source_measure = max(1, len("".join(source_text.split())))
        target_measure = max(1, len("".join(target_text.split())))
        ratio = target_measure / source_measure
        min_ratio, max_ratio = 0.15, 2.5
    else:
        source_measure = max(1, len(source_text.split()))
        target_measure = max(1, len(target_text.split()))
        ratio = target_measure / source_measure
        min_ratio, max_ratio = 0.25, 3.5

    # Une traduction extrêmement raccourcie ou gonflée peut signaler une omission.
    if ratio < min_ratio or ratio > max_ratio:
        issues.append("longueur globale anormale par rapport au texte source")
    return issues


def validate_translation_bundle(original: dict, translations: dict) -> dict:
    """Valide séparément chaque langue et ne retourne que les résultats explicites."""
    results = {}
    if not isinstance(translations, dict):
        return results
    for language in LANGUAGE_CODES:
        candidate = translations.get(language)
        if isinstance(candidate, dict):
            results[language] = validate_translation(original, candidate, language)
    return results
