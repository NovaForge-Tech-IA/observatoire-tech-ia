# Zyveriq — Technologie, intelligence artificielle et gaming

Zyveriq est un projet public de veille éditoriale et d'expérimentation autour de la technologie, de l'intelligence artificielle et des jeux vidéo. Il rassemble un site web, un catalogue d'articles sourcés, des documentaires audio/vidéo, des outils de création dans le navigateur et un laboratoire de développement local.

> **État du projet :** certaines fonctions sont opérationnelles, d'autres restent expérimentales ou locales. Ce dépôt ne doit pas être présenté comme un service cloud entièrement terminé ni comme un système disponible en continu.

## Accéder au site

- **Accueil public :** https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html
- **Centre de pilotage :** https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/espace.html
- **Code source :** https://github.com/NovaForge-Tech-IA/observatoire-tech-ia

Le site publie des articles, des sources et des documentaires. Les contenus assistés par IA peuvent contenir des erreurs : consultez toujours les sources originales et vérifiez les informations importantes.

## Ce que le projet contient

### Média et publications
- Collecte planifiée de sources publiques et préparation d'articles avec assistance IA.
- Catalogue d'articles avec recherche et filtres thématiques.
- Narration audio lorsque le fournisseur vocal et les ressources nécessaires sont disponibles.
- Documentaires avec médias, sous-titres et variantes linguistiques lorsqu'ils ont été générés.
- Archivage et nettoyage programmé de certaines anciennes publications.

### Site et outils publics
- Site web responsive et application web installable (PWA).
- Mise en cache hors ligne des pages essentielles et du catalogue après une première visite ; les gros médias ne sont pas mis en cache par défaut.
- Interface disponible en français, anglais, espagnol, allemand, portugais, arabe et chinois. Le choix de langue est mémorisé et l'arabe utilise une mise en page de droite à gauche.
- Éditeur visuel local : création et aperçu de pages HTML, sauvegarde dans le navigateur et export.
- Atelier public : génération et téléchargement local de modèles de projets sous forme de ZIP (sites, applications, jeux et projets techniques).
- Défis éducatifs avec progression personnelle enregistrée sur l'appareil et fonctions d'export/import. Aucun classement mondial n'est actuellement fourni.

### Laboratoire local et expérimentation IA
- Tableau de bord privé exécuté sur l'ordinateur de l'utilisateur avec Python.
- File locale de missions, feuille de route, portefeuille R&D et prototypes.
- Plusieurs rôles d'agents spécialisés peuvent être coordonnés pour une mission bornée.
- Les prototypes et modèles exportés sont des bases de départ : ils ne constituent pas un éditeur universel de jeux, de logiciels ou de vidéos.
- Les missions locales ne sont pas des agents autonomes hébergés en permanence.

### Fournisseurs IA
- Groq est utilisé par certains workflows de publication ; son utilisation réelle est vérifiable dans les journaux des exécutions concernées.
- Hugging Face est intégré comme option de fournisseur/repli, mais son fonctionnement réel dépend de l'accès, des quotas et d'éventuels crédits. Il ne faut pas le considérer comme un service toujours gratuit ou toujours disponible.
- Les clés des fournisseurs doivent rester dans les secrets ou variables d'environnement appropriés, jamais dans le code public.

## Ce qui n'est pas encore fourni

- Pas de service privé cloud complet avec stockage et authentification gérés par Zyveriq pour toutes les fonctions.
- Pas d'agents IA indépendants travaillant en continu 24 h/24.
- Pas de classement mondial synchronisé pour les défis.
- L'éditeur et plusieurs outils de création fonctionnent localement dans le navigateur ; ils ne publient pas automatiquement les projets dans un espace cloud.
- Les traductions de l'interface ne signifient pas que chaque article et chaque documentaire disposent de toutes les traductions, narrations et vidéos.
- Les textes de conditions et de confidentialité du dépôt sont des documents de préparation et ne constituent pas une certification juridique.
- Les fonctions nécessitant Cloudflare, ses paramètres, ses secrets ou son tableau de bord doivent être vérifiées séparément avec un accès autorisé.

GitHub Actions exécute des tâches déclenchées ou planifiées. Cela ne transforme pas le dépôt en serveur permanent et ne garantit pas un fonctionnement 24 h/24.

## Architecture et vérification

Le dépôt contient notamment :
- `.github/workflows/` : automatisations, tests, contrôles qualité/sécurité et surveillance.
- `site/` : pages publiques, styles, scripts, catalogue et médias.
- `worker/` : code du Worker et migrations de base de données lorsqu'ils sont présents.
- `tests/` : tests automatisés.
- `docs/` : documentation, audits et état d'avancement.

Les résultats doivent être interprétés en fonction du commit et de l'exécution concernés. Un workflow réussi ne prouve pas à lui seul que toutes les fonctions sont terminées ou que les services externes sont disponibles.

Consultez [l'état d'avancement détaillé](docs/ETAT_AVANCEMENT_GLOBAL.md), les workflows dans l'onglet Actions et les Pull Requests pour connaître l'état vérifiable du projet.

## Développement local

Prérequis : Git et Python 3. Clonez le dépôt :

```bash
git clone https://github.com/NovaForge-Tech-IA/observatoire-tech-ia.git
cd observatoire-tech-ia
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python laboratoire_dashboard.py
```

Le tableau de bord local écoute normalement sur `http://127.0.0.1:8765/`. Il fonctionne uniquement tant que l'ordinateur et le processus Python restent actifs. Ne l'exposez pas sur Internet et ne remplacez pas l'adresse locale par `0.0.0.0`.

## Sécurité et confidentialité

**Ce dépôt et le site GitHub Pages sont publics.** Tout fichier suivi par Git ainsi que son historique peuvent être consultés et copiés. N'ajoutez aucune clé API, donnée personnelle, note privée ou recherche confidentielle.

Le dossier local `.laboratoire_prive/` est ignoré par Git, mais cette règle ne rend pas confidentiels les fichiers déjà suivis ou présents dans l'historique. Une suppression dans le dernier commit ne retire pas automatiquement les anciennes versions.

Aucune intégration Discord n'est utilisée. Les services externes, comptes, DNS, secrets et déploiements doivent être vérifiés uniquement avec les autorisations appropriées.

## Transparence

Le projet est développé avec l'aide d'outils d'IA et de workflows automatisés. Les métadonnées de génération ne sont disponibles que pour les publications et exécutions qui les enregistrent effectivement. Les informations inconnues ne doivent pas être inventées.

Les contributions, corrections et améliorations doivent être testées avant fusion dans `main`. Les rapports doivent distinguer clairement ce qui a été codé, testé, déployé et ce qui reste bloqué.
