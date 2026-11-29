# Ingestion documentaire locale Zyveriq

## Objectif

MarkItDown, publié par Microsoft sous licence MIT, convertit des documents en Markdown structuré pour préparer une future indexation et analyse par les outils Zyveriq. Cette brique est un utilitaire local : elle ne crée ni compte utilisateur, ni API hébergée, ni service de téléversement.

## Installation facultative

Dans un environnement virtuel Python :

```bash
python -m venv .venv
# Linux
source .venv/bin/activate
# Windows : .venv\\Scripts\\activate
python -m pip install -r requirements-documents.txt
```

Le fichier `requirements-documents.txt` est séparé des dépendances du site et des workflows habituels : MarkItDown n'alourdit donc pas chaque installation ou exécution CI.

## Utilisation

```bash
python outils/convertir_document_markdown.py ./mon-document.pdf
```

La sortie est enregistrée par défaut dans `.laboratoire_prive/markdown/`, dossier local privé ignoré par Git. Un autre dossier peut être choisi avec `--sortie`.

Formats autorisés par ce premier adaptateur : PDF, DOCX, PPTX, XLSX, HTML, CSV, JSON, XML, TXT, EPUB et images courantes. Limite d'entrée : 20 Mio par fichier. Les formats supplémentaires ne sont pas activés implicitement.

## Sécurité et limites

- Le script accepte un chemin de fichier local, pas une URL.
- Il utilise `convert_local()` et une liste d'extensions autorisées ; aucun serveur HTTP n'est démarré.
- Les documents ne sont pas envoyés à Microsoft, Azure ou à un autre fournisseur par ce script.
- La conversion peut échouer sur des fichiers chiffrés, endommagés ou complexes ; le Markdown obtenu doit être vérifié avant toute utilisation par un agent.
- MarkItDown n'est pas un convertisseur de mise en page fidèle : il vise l'extraction de contenu pour l'analyse.
- L'OCR avancé, le sous-titrage ou la transcription peuvent nécessiter des dépendances supplémentaires ou des services externes ; ils ne sont pas activés ici.
- Ne jamais traiter directement un fichier non fiable fourni par un utilisateur sur un serveur public. Une future fonction d'import doit ajouter isolation, quotas, antivirus/contrôle de contenu, authentification et suppression automatique.
- Ne pas placer de documents privés dans le dépôt GitHub public.

## Autres briques open source à évaluer

| Projet | Éditeur / communauté | Usage envisagé | Licence indicative |
|---|---|---|---|
| [MarkItDown](https://github.com/microsoft/markitdown) | Microsoft | Documents vers Markdown | MIT |
| [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) | PaddlePaddle | OCR multilingue pour scans et images | Apache-2.0 |
| [Docling](https://github.com/docling-project/docling) | IBM et communauté | Extraction structurée de documents complexes | MIT |
| [Apache Tika](https://github.com/apache/tika) | Apache Software Foundation | Détection de formats et extraction de texte/métadonnées | Apache-2.0 |

Les licences et dépendances des modèles/données doivent être revérifiées avant chaque intégration. « Open source » ne signifie pas que l'hébergement, le calcul GPU ou les appels API sont gratuits. Ces outils ne sont pas tous installés par cette PR : seul MarkItDown est intégré dans ce premier lot.

## Étapes avant mise en production

1. Installer les dépendances facultatives dans un environnement isolé.
2. Ajouter des tests automatisés avec fichiers synthétiques non sensibles.
3. Vérifier les licences des dépendances et la taille réelle des paquets.
4. Si une importation web est envisagée, concevoir un service isolé avec limites de débit, de taille, de durée et de stockage.
5. Ne pas connecter l'outil aux comptes utilisateurs tant que l'authentification et la modération ne sont pas prêtes.
