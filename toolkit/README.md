# ForgeKit — boîte à outils professionnelle

Projet autonome de contrôle qualité et d'audit logiciel pour l'atelier IA.

## Principes
- Gratuit, Python 3.11+, sans service externe requis.
- Lecture seule par défaut : aucun fichier audité n'est modifié.
- Aucun secret ou mot de passe transmis à un service externe.
- Toute modification et publication exige une validation humaine.
- Les rapports locaux ne doivent pas contenir de données sensibles.

## Outils
- forgekit inspect DOSSIER : inventaire des fichiers, extensions et tailles.
- forgekit check DOSSIER : détection heuristique de TODO/FIXME et de motifs pouvant ressembler à des secrets.
- forgekit report DOSSIER --output reports/audit.md : rapport Markdown.
- Tests pytest, qualité Ruff, analyse Bandit et workflow GitHub Actions.

## Installation
python -m venv .venv
# Windows : .venv\Scripts\activate
# Linux/macOS : source .venv/bin/activate
pip install -e ".[dev]"

## Exécution
forgekit inspect ../mon-projet
forgekit check ../mon-projet
forgekit report ../mon-projet
pytest
ruff check .
bandit -q -r src

## Limites
ForgeKit n'est ni un antivirus, ni un audit complet, ni un agent autonome autorisé à publier. Les alertes peuvent être fausses ou incomplètes. Ne jamais lancer automatiquement du code inconnu ni intégrer des clés API dans les commandes.

## État
Prototype initial sur une branche isolée. Non intégré au site public et non déployé. Revue humaine et tests requis avant toute utilisation en production.
