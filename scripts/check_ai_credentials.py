"""Vérifie les identifiants Groq et Hugging Face sans lancer d'inférence.

Aucune clé n'est affichée, écrite dans un fichier ou envoyée dans les logs.
Les requêtes sont limitées aux endpoints de vérification d'identité/catalogue.
"""
import os
import sys
import requests


def check_groq():
    key = os.getenv("GROQ_API_KEY")
    if not key:
        print("GROQ: IGNORÉ (secret GROQ_API_KEY absent)")
        return None
    response = requests.get(
        "https://api.groq.com/openai/v1/models",
        headers={"Authorization": f"Bearer {key}"},
        timeout=20,
    )
    if response.status_code != 200:
        print(f"GROQ: ÉCHEC HTTP {response.status_code}")
        return False
    print("GROQ: OK (authentification et catalogue accessibles)")
    return True


def check_huggingface():
    token = os.getenv("HF_TOKEN") or os.getenv("HF_API_KEY")
    if not token:
        print("HUGGING FACE: IGNORÉ (HF_TOKEN/HF_API_KEY absent)")
        return None
    response = requests.get(
        "https://huggingface.co/api/whoami-v2",
        headers={"Authorization": f"Bearer {token}"},
        timeout=20,
    )
    if response.status_code != 200:
        print(f"HUGGING FACE: ÉCHEC HTTP {response.status_code}")
        return False
    print("HUGGING FACE: OK (jeton reconnu)")
    return True


def main():
    results = [check_groq(), check_huggingface()]
    failures = sum(result is False for result in results)
    checked = sum(result is not None for result in results)
    if failures:
        print(f"ÉCHEC: {failures} fournisseur(s) IA inaccessible(s).")
        return 1
    if not checked:
        print("AVERTISSEMENT: aucun secret IA fourni; vérification ignorée.")
    else:
        print(f"Vérification terminée: {checked} fournisseur(s) contrôlé(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
