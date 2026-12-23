# Revue prudente Zyveriq — 2026-12-13

## Périmètre et règles

Revue en lecture seule de `main`, des PR ouvertes, des workflows et de leurs résultats. Cette note ne modifie aucun comportement applicatif. Aucun secret, jeton, mot de passe, contenu privé ou donnée personnelle n'est inclus.

Aucune fusion, aucun déploiement, aucune migration D1 distante, aucune modification de secret, domaine ou réglage d'authentification.

## État observé

- `main` au début du cycle : `1f15358049358d1df48199a3c7ec8bd0cccb73b6` (commit « Traduire progressivement les archives publiques », 2026-12-13).
- PR #109 reste ouverte et en brouillon, branche `integration/zyveriq-consolidation`.
- Comparaison GitHub de `main` avec cette branche : 112 commits en avance, 4 commits en retard, état `diverged`; merge-base `59f9eddaaecb41f772c87c07a8fe9014e8766f8e`.
- La PR #109 n'est donc pas une base sûre pour une intégration immédiate. Ne pas la fusionner ni la mettre à jour automatiquement : la réconciliation doit être examinée fichier par fichier, notamment pour le Worker, l'authentification, les pages communautaires et la migration D1.

## CI et sécurité

- Sur la tête PR #109 examinée (`62a12010f08177b7da6ee472994d012610b5cf56)), les trois workflows disponibles — qualité Python, analyse avancée, tests Worker — ont retourné `success`.
- Ces résultats concernent cette tête de branche, pas le `main` actuel.
- Sur `main`, le workflow d'auto-évaluation `49075339638` a échoué le 2026-12-13. Le rapport d'artefact indique 299 tests exécutés et un échec dans `python_tests`; syntaxe Python et healthcheck réussis. L'extrait conservé ne contient pas le nom du test en échec, donc aucune correction ne peut être attribuée de façon fiable à ce stade.
- Le workflow de surveillance de production `49054801673` a réussi sur le commit précédent `14a8573b1b67e50392dc57c8406dfa804bc0c756`, le 2026-12-13. Il ne prouve pas l'accessibilité à cet instant du commit `main` courant.
- Le déploiement Pages `49065940015` associé au commit courant `1f15358049358d1df48199a3c7ec8bd0cccb73b6` a réussi.
- Le workflow avancé de `main` contient Ruff, Bandit, pip-audit, Gitleaks et CodeQL Python/JavaScript. Sa planification est hebdomadaire.
- Dependabot sur `main` couvre pip et GitHub Actions chaque semaine. Aucun écosystème npm n'est configuré dans le fichier Dependabot consulté; vérifier la présence réelle de dépendances npm avant d'en ajouter un.

## Dépendances et alertes externes

- `requirements.txt` déclare Groq, Requests, edge-tts, Hugging Face Hub, defusedxml, Pillow et lingua-language-detector avec bornes minimales, sans verrouillage exact dans ce fichier.
- Ne pas déclarer ces versions vulnérables sans résultat pip-audit récent. Le rapport de la PR ne remplace pas un audit du commit `main`.
- Le catalogue CISA KEV et les avis CERT-EU doivent guider la priorisation par produits réellement utilisés, versions et exposition. Un avis sur Cisco Secure Email Gateway publié par CERT-EU le 10 décembre 2026 est un signal de veille, pas une preuve d'exposition de Zyveriq.

## Disponibilité

- GitHub Pages build/deployment sur le commit courant : succès.
- La surveillance HTTP du site n'a pas été confirmée pour le commit courant pendant ce cycle; l'accès direct externe n'a pas pu être vérifié par le navigateur disponible. Ne pas annoncer une disponibilité HTTP en temps réel sur la seule base d'un build réussi.

## Actions recommandées

1. Reproduire le test Python en échec sur un environnement propre et récupérer son nom exact depuis les logs complets; corriger seulement après reproduction.
2. Exécuter/consulter pip-audit sur le commit courant `main` et traiter les vulnérabilités confirmées selon leur exploitabilité et les chemins réellement utilisés.
3. Vérifier les derniers résultats CodeQL, Gitleaks, Bandit et Dependabot pour `main`, pas seulement pour une PR.
4. Réconcilier PR #109 depuis le `main` courant dans une nouvelle branche de travail après revue des conflits; conserver la PR existante en brouillon tant que la différence n'est pas expliquée.
5. Avant toute migration distante ou activation de fonctions communautaires : sauvegarde D1 vérifiée, tests avec comptes synthétiques, revue manuelle et approbation explicite.

## Limites et validations

Les tests automatisés ne constituent pas un audit de sécurité indépendant et ne valident pas les services Logto/Cloudflare réels. Les pages juridiques restent à faire relire. Avant publication publique, traitement de données de mineurs, messages privés ou vidéos : validation d'un parent/tuteur et d'un professionnel compétent requise.

---
Compte rendu technique daté du 2026-12-13.