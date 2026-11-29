# Ingestion documentaire locale Zyveriq

## Objectif
MarkItDown, publié par Microsoft sous licence MIT, convertit des documents locaux en Markdown pour préparer leur analyse. Cette brique n'est ni un service hébergé, ni un téléversement web.

## Installation facultative
Dans un environnement virtuel Python :
```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-documents.txt
``
Sur Windows, activez avec `.venv\\Scripts\\activate`.

## Utilisation
```bash
python outils/convertir_document_markdown.py ./mon-document.pdf
``
Sortie par défaut : `.laboratoire_prive/markdown/`, ignoré par Git. Utilisez `--sortie` pour changer le dossier.

Formats autorisés : PDF, DOCX, PPTX, XLSX, HTML, CSV, JSON, XML, TXT, MD, EPUB et images courantes. Taille maximale : 20 Mio par fichier.

## Sécurité et limites
- Chemin de fichier local uniquement ; aucune URL acceptée.
- Conversion locale avec `convert_local()`, sans serveur HTTP ni appel API explicite.
- Fichiers vides, formats inconnus et fichiers trop volumineux refusés.
- Refuse d'écraser un Markdown déjà présent.
- La conversion peut échouer sur des fichiers chiffrés, endommagés ou complexes.
- Le résultat extrait doit être vérifié avant toute utilisation par un agent.
- Ne pas traiter des fichiers non fiables dans un service public. Une future importation web exige isolation, quotas, antivirus, authentification, modération et suppression.
- Ne jamais placer de documents privés dans le dépôt GitHub public.

## Autres briques à évaluer plus tard
| Projet | Usage | Licence indicative |
|---|---|---|
| MarkItDown | Documents vers Markdown | MIT |
| PaddleOCR | OCR multilingue | Apache-2.0 |
| Docling | Extraction structurée | MIT |
| Apache Tika | Détection et extraction | Apache-2.0 |

Les licences des dépendances et modèles doivent être revérifiées. Open source ne signifie pas hébergement ou calcul illimité et gratuit. Seul MarkItDown est intégré ici.

## Vérification
```bash
python -m unittest tests.test_convertir_document_markdown -v
``
Les tests utilisent des fichiers temporaires synthétiques et ne nécessitent pas d'installer MarkItDown.
