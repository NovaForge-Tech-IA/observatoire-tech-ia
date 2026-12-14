# Vérification automatique du code

Le dépôt utilise **pre-commit** comme contrôle avant commit et dans GitHub Actions.

## Contrôles

- Ruff : erreurs et règles de qualité Python, sans modifier automatiquement le code.
- Ruff format : formatage Python.
- Prettier : JavaScript, TypeScript, HTML, CSS, JSON, YAML et Markdown.
- pre-commit-hooks : YAML/JSON valides, conflits Git, clés privées, syntaxe Python, fichiers volumineux et espaces.

CodeQL, Bandit, Gitleaks, pip-audit et les tests existants restent complémentaires.

## Activer le contrôle sur son ordinateur

```bash
python -m pip install pre-commit
pre-commit install
pre-commit run --all-files
```

Après installation, les contrôles se lancent automatiquement avant chaque commit local. GitHub Actions recontrôle les fichiers modifiés dans chaque pull request vers `main`.

Les contrôles sont en lecture seule : ils signalent les écarts sans réécrire les fichiers. Corriger les alertes puis relancer les contrôles.

## Limites

Aucun analyseur ne garantit l'absence de bugs ni ne comprend parfaitement chaque intention métier. Les tests, la revue humaine et les contrôles de sécurité restent obligatoires. Aucun outil n'envoie le code à un service externe de notation ; les hooks utilisent les outils open source déclarés ici.
