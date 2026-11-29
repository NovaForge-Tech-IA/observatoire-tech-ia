"""Veille agrégée sur des tendances publiques, sans profilage ni archivage de posts.

Les API sociales sont interrogées en lecture seule. Aucun nom de compte, texte de post,
identifiant d'utilisateur ou URL de profil n'est conservé. Les résultats sont agrégés
par sujet et par jour. Les flux éditoriaux servent de contexte vérifiable.
"""
from __future__ import annotations

import json
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import quote

import requests

from sources_specialisees import fetch_specialized_sources

TIMEOUT = 10
MAX_POSTS_PER_QUERY = 20
SOCIAL_QUERIES = {
    "intelligence artificielle": ("ai", "intelligenceartificielle", "machinelearning"),
    "jeux vidéo": ("gaming", "jeuxvideo", "videogames"),
    "création de jeux": ("gamedev", "indiedev", "godot", "unity3d"),
    "technologie": ("technology", "tech", "opensource"),
}
BLUESKY_ENDPOINT = "https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts"
MASTODON_BASE = "https://mastodon.social/api/v1/timelines/tag/"
USER_AGENT = "ZyveriqPublicTrendMonitor/1.0"


def _count_bluesky(query: str, session=requests) -> int:
    response = session.get(
        BLUESKY_ENDPOINT,
        params={"q": query, "limit": MAX_POSTS_PER_QUERY, "sort": "latest"},
        timeout=TIMEOUT,
        headers={"User-Agent": USER_AGENT},
    )
    response.raise_for_status()
    payload = response.json()
    posts = payload.get("posts", []) if isinstance(payload, dict) else []
    return min(len(posts), MAX_POSTS_PER_QUERY) if isinstance(posts, list) else 0


def _count_mastodon(tag: str, session=requests) -> int:
    response = session.get(
        MASTODON_BASE + quote(tag, safe=""),
        params={"limit": MAX_POSTS_PER_QUERY},
        timeout=TIMEOUT,
        headers={"User-Agent": USER_AGENT},
    )
    response.raise_for_status()
    payload = response.json()
    return min(len(payload), MAX_POSTS_PER_QUERY) if isinstance(payload, list) else 0


def collect_social_counts(session=requests) -> tuple[dict, list[str]]:
    """Retourne des volumes agrégés uniquement ; les posts ne sont jamais persistés."""
    totals = Counter()
    errors = []
    for topic, tags in SOCIAL_QUERIES.items():
        for tag in tags:
            try:
                totals[topic] += _count_mastodon(tag, session=session)
            except (requests.RequestException, ValueError, TypeError):
                errors.append(f"mastodon:{tag}")
            if tag in {"intelligenceartificielle", "gaming", "gamedev", "technology"}:
                try:
                    totals[topic] += _count_bluesky(tag, session=session)
                except (requests.RequestException, ValueError, TypeError):
                    errors.append(f"bluesky:{tag}")
    return dict(totals), errors


def build_report(social_counts: dict, editorial_sources: list[dict],
                 errors: list[str] | None = None, now: datetime | None = None) -> dict:
    now = now or datetime.now(UTC)
    valid_counts = [
        (topic, count)
        for topic, count in social_counts.items()
        if isinstance(count, int) and not isinstance(count, bool) and count >= 0
    ]
    topics = [
        {
            "topic": str(topic)[:80],
            "public_post_count_sample": min(count, 100000),
            "interpretation": "volume indicatif sur un échantillon limité",
        }
        for topic, count in sorted(valid_counts, key=lambda pair: (-pair[1], str(pair[0])))
    ]
    sources = []
    seen = set()
    for item in editorial_sources:
        url = item.get("url", "")
        if not isinstance(url, str) or not url.startswith("https://") or url in seen:
            continue
        seen.add(url)
        sources.append({
            "title": str(item.get("title", ""))[:220],
            "publisher": str(item.get("publisher", ""))[:100],
            "url": url,
            "published": str(item.get("published", ""))[:80],
            "source_type": str(item.get("source_type", "source_externe"))[:40],
        })
    return {
        "generated_at": now.isoformat(timespec="seconds"),
        "method": "comptage agrégé d'échantillons publics Bluesky/Mastodon + flux RSS éditoriaux",
        "topics": topics,
        "editorial_sources": sources[:30],
        "collection_errors": sorted(set(errors or [])),
        "privacy": {
            "stores_posts": False,
            "stores_account_ids": False,
            "stores_profile_urls": False,
            "individual_profiling": False,
        },
        "limitations": [
            "Les volumes sont des échantillons limités, pas des statistiques représentatives.",
            "Les tendances ne prouvent ni popularité générale ni véracité d'une affirmation.",
            "Une validation éditoriale et des sources primaires sont nécessaires avant publication.",
        ],
    }


def run(output: Path | str = "veille_tendances.json", session=requests) -> dict:
    counts, errors = collect_social_counts(session=session)
    sources = []
    for theme in ("intelligence artificielle", "gaming", "moteur de jeu"):
        try:
            sources.extend(fetch_specialized_sources(theme, limit=8))
        except (requests.RequestException, ValueError, TypeError, OSError) as exc:
            errors.append(f"rss:{theme}:{type(exc).__name__}")
    report = build_report(counts, sources, errors)
    Path(output).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n",
                            encoding="utf-8")
    print(json.dumps({"topics": len(report["topics"]),
                      "editorial_sources": len(report["editorial_sources"]),
                      "collection_errors": len(report["collection_errors"])},
                     ensure_ascii=False))
    return report


if __name__ == "__main__":
    run()
