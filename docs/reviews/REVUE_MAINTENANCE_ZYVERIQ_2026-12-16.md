# Revue de maintenance Zyveriq — 16 décembre 2026

## Périmètre et précautions
Revue en lecture seule de l'état de référence de `main`, des PR ouvertes, des contrôles GitHub Actions et des fichiers de configuration. Cycle de travail isolé sur `audit/zyveriq-maintenance-2026-12-16`, créée depuis `main` à la révision `8b16333bf77189c54a868a1866cebecb3e80ccc1`.

Aucune fusion, aucun déploiement, aucune migration D1, aucun changement de secret, domaine ou réglage d'authentification. Aucun contenu privé, secret ou donnée personnelle exporté.

## État de référence
- Dépôt public : `NovaForge-Tech-IA/observatoire-tech-ia`; branche par défaut : `main`.
- SHA de base observé via les références de base des PR #111 et #112 : `8b16333bf77189c54a868a1866cebecb3e80ccc1`.
- PR ouvertes pertinentes : #109 (consolidation de grande ampleur, 112 commits et migration D1 consolidée non appliquée en production selon sa description), #110 (revue documentaire), #111 (maintenance), #112 (accueil 3D). Elles restent en brouillon. Plusieurs autres PR historiques sont aussi ouvertes : éviter toute fusion groupée sans analyse de dépendances et de divergence.
- PR #109 annonce une base de PR différente (`59f9ed...`) de la base actuelle observée pour #111/#112. Ne pas supposer que ces branches sont interchangeables.

## CI — résultats observés le 15 décembre
Runs de la PR #111, tête `51d3e9ea2af43c4acaf4572686aa281e72ae477f`, commit de fusion de test `3e3efd726a859a7f72ae584a8685b278019371aa` :
- Tests automatiques : échec. Un test échoue dans `tests/test_pwa.py::test_account_is_required_before_all_application_pages` : il attend `src="./auth-guard.js"` dans `site/documentaire-test.html`, mais cette page ne contient pas cette référence.
- Analyse avancée : échec dans Ruff sur `tests/test_security_automation_config.py:1:1`, règle I001 (imports non triés).
- CodeQL JavaScript/TypeScript : réussi.
- CodeQL Python : réussi.
- Gitleaks : réussi.
- Bandit et pip-audit : ignorés car le job s'arrête sur l'échec Ruff. Aucun résultat vert ne peut leur être attribué pour ce run.
- Tests navigateur Playwright : réussis dans le job de cette PR.
- La recherche des runs push pour le SHA de base n'a retourné aucun run via l'action consultée ; cela ne prouve pas qu'aucun run n'existe. L'état complet des derniers workflows de `main` reste à confirmer.

### Analyse du défaut d'authentification de test
Le test classe `documentaire-test.html` parmi les pages protégées, mais la page ne contient pas le garde partagé. Je n'ai pas modifié le test pour déclarer la page publique et je n'ai pas ajouté de garde : ce serait choisir une politique d'accès sans validation du propriétaire. La décision sur le caractère public ou privé de ce documentaire est un bloqueur à faire valider avant tout changement. Ne pas modifier le fournisseur, les paramètres ou les secrets d'authentification pendant cette revue.

## Configuration de sécurité et dépendances
- `.github/workflows/analyse-avancee.yml` sur `main` planifie l'analyse avancée chaque lundi à 05:23 UTC, pas quotidiennement. La PR #111 propose une fréquence quotidienne mais cette modification n'est pas fusionnée.
- Le workflow prévoit Ruff, Bandit, pip-audit, Gitleaks et CodeQL Python/JavaScript. Le résultat réel dépend de l'exécution complète de chaque job.
- `.github/dependabot.yml` couvre pip et GitHub Actions avec une fréquence hebdomadaire.
- `worker/package.json` déclare un script de test et Node >=22, mais pas de dépendances npm ni devDependencies. La configuration Dependabot n'inclut donc pas npm actuellement ; confirmer les dépendances Worker effectives avant d'ajouter un écosystème npm.
- `requirements.txt` utilise des bornes minimales (groq, requests, edge-tts, huggingface_hub, defusedxml, Pillow, lingua-language-detector). Pas de résultat pip-audit concluant obtenu dans ce cycle ; les versions résolues et vulnérabilités transitives ne sont donc pas certifiées ici.
- Gitleaks ne signale pas de secret dans le run examiné ; cela ne constitue pas une garantie absolue de l'absence de secrets.

## Site et disponibilité
Le fichier `site/index.html` existe sur `main` et référence l'URL GitHub Pages `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html`. Le chargement du site public en direct n'a pas pu être confirmé par la vérification web utilisée (URL inaccessible via le lecteur). La réussite du test Playwright local sur la PR #111 n'est pas une preuve de disponibilité publique, DNS, TLS, pages GitHub ou API Worker.

## Veille publique — sources consultées le 16 décembre 2026
- CERT-FR, bulletin du 14 décembre 2026 : vulnérabilités significatives et exploitées dans Microsoft .NET/IIS et Fortinet FortiManager/FortiAnalyzer ; autres avis récents à examiner selon l'inventaire réel des composants. Source : https://cert.cyber.gouv.fr/actualite/CERTFR-2026-ACT-052/
- CERT-FR, avis du 14 décembre 2026 sur Xen ; pertinence conditionnée à l'usage réel de Xen. Source : https://www.cert.cyber.gouv.fr/avis/
- Google, annonce du 15 décembre 2026 de Gemini Decision 2, capacités multimodales texte/image/audio/vidéo/PDF. À traiter comme veille éditoriale, pas comme dépendance ou fonctionnalité Zyveriq. Source : https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/
- Google, annonce du 2 décembre 2026 de Gemini 4 Live et Live Translate, centrée sur la voix et la traduction en temps réel. Source : https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/
- GitHub Changelog de novembre 2026 : évolutions de secret scanning, supply-chain et revue de code IA ; intérêt à suivre les contrôles natifs sans les considérer comme substituts à CodeQL/Gitleaks/Dependabot. Source : https://github.blog/changelog/

Aucune annonce gaming spécifique suffisamment vérifiée par une source primaire n'a été retenue dans ce cycle.

## Actions et décisions
1. Garder #111 en brouillon : corriger Ruff sur la branche concernée, puis relancer le workflow pour que Bandit et pip-audit s'exécutent.
2. Obtenir une décision explicite sur le caractère public/privé de `documentaire-test.html` avant de modifier le test ou le code d'authentification.
3. Vérifier les alertes Dependabot ouvertes et les versions transitives par un run pip-audit complet.
4. Refaire une vérification HTTP indépendante de GitHub Pages et des API, sans appeler de route d'écriture.
5. Conserver #112 en brouillon jusqu'à validation des tests et inspection visuelle réelle sur mobile, tablette et ordinateur.
6. Avant toute étape juridique, traitement de données de mineurs, publication publique, ou activation de messages/vidéos : validation préalable d'un parent/tuteur et d'un professionnel compétent.

## Tests ajoutés dans ce cycle
Aucun test applicatif n'a été modifié ni ajouté : le seul échec de test trouvé porte sur une politique d'accès ambiguë. Le corriger par hypothèse risquerait de changer implicitement l'exposition d'un contenu. Ce point est documenté comme bloqueur, plutôt que de fabriquer un test vert. La validation CI de ce rapport et de la branche dédiée reste à obtenir.

## Conclusion
Aucune fonctionnalité n'est déclarée terminée. Les constats sont reproductibles à partir des runs et fichiers cités ; disponibilité publique, Bandit, pip-audit, état exhaustif des workflows de main et décision d'accès au documentaire restent non confirmés.


## Addendum — mouvement de main pendant le cycle
Après la création de la branche et de la PR #113, `main` a avancé d'un commit : `49ca3f2dff5ecfa15747b3391210ec93a6acb334` (« Nettoyer les archives documentaires de plus de 30 jours », 16 décembre 2026). Le compare confirme un seul commit en avance et aucun commit de retard par rapport à la référence initiale. Ce commit supprime cinq anciens fichiers MP3 d'archives dans `site/audio/`. La PR #113 cible désormais cette tête de main et GitHub indique `mergeable=true`; aucun rebase n'a été nécessaire ni effectué. Le run CI de la PR #113 n'était pas encore disponible lors de la vérification.

## Addendum — Dependabot
La recherche des PR ouvertes du bot a fait ressortir notamment #13 (actions/checkout), #15 (huggingface-hub), #17 (Pillow), #18 (Groq) et #19 (Requests). Ces PR datent de fin novembre et restent ouvertes dans les résultats consultés. Leur existence n'indique pas qu'elles soient des alertes de vulnérabilité : il s'agit de mises à jour de versions proposées. Examiner leurs tests, compatibilités et éventuels conflits avant toute approbation.
