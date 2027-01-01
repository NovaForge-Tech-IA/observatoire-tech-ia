# Revue de maintenance Zyveriq — 15 décembre 2026

## Périmètre et précautions
Revue en lecture seule de l'état de `main`, des PR, des contrôles GitHub Actions et des fichiers de configuration. Le seul correctif proposé dans ce cycle réordonne les imports d'un test de configuration pour satisfaire Ruff. Aucun changement de `main`, fusion, déploiement, migration D1, secret, domaine ou réglage d'authentification. Aucun contenu privé, mot de passe, secret ou donnée personnelle transféré.

## État du dépôt et PR
- Dépôt public accessible : `NovaForge-Tech-IA/observatoire-tech-ia`; branche par défaut `main`.
- SHA de base observé sur les PR de maintenance et design : `8b16333bf77189c54a868a1866cebecb3e80ccc1`.
- PR #112 — scène d'accueil 3D et interaction du logo : ouverte, brouillon, mergeable selon GitHub. 8 commits, 4 fichiers, 248 ajouts. Tests statiques présents ; rendu visuel réel à vérifier sur navigateurs 390/768/1280 px. Ne pas considérer le design comme validé visuellement sur la seule base des tests statiques.
- PR #111 — maintenance sécurité : ouverte, brouillon, mergeable selon GitHub. Sa tête `f821c562c3a32c8911b7c8d14fd6fc3921d0fa47` a été testée dans deux workflows ; les deux échouent actuellement.
- PR #109 demeure une consolidation volumineuse dont la description signale une divergence/base ancienne, des migrations D1 non appliquées et des validations réelles Logto/Cloudflare manquantes. Ne pas la fusionner en bloc.
- Les PR #110 et #111 sont des rapports/configurations de maintenance distincts ; les résultats d'une branche ne valent pas validation de production.

## Résultats CI vérifiés — PR #111
Run analyse avancée `49233697115` :
- Ruff : échec immédiat, diagnostic précis : `tests/test_security_automation_config.py:1:1 I001 Import block is un-sorted or un-formatted`.
- Bandit et pip-audit : ignorés car le job s'est arrêté sur Ruff ; aucune conclusion de vulnérabilité ne peut en être tirée.
- Gitleaks : succès.
- CodeQL Python : succès.
- CodeQL JavaScript/TypeScript : succès.
- Tests navigateur de toutes les pages et parcours responsive : succès.

Run tests automatiques `49233697167` :
- 301 tests exécutés, 1 échec : `test_account_is_required_before_all_application_pages`.
- L'assertion échoue sur `documentaire-test.html`, car elle attend `src="./auth-guard.js"` dans cette page.
- Ce point nécessite de vérifier la politique d'accès attendue pour cette page documentaire de test et la portée du test. Aucun ajout aveugle d'un garde d'authentification n'est proposé, car cela pourrait casser l'accès public documentaire ou les tests.
- Les étapes suivantes (JSON et fichiers indispensables) ont été ignorées après l'échec.

## Configuration sécurité observée sur main
- `.github/workflows/analyse-avancee.yml` inclut Ruff, Bandit, pip-audit, Gitleaks et CodeQL pour Python et JavaScript/TypeScript.
- Sur `main`, l'analyse avancée est planifiée chaque lundi à 05:23 UTC ; la PR #111 propose une fréquence quotidienne, sans désactiver les déclencheurs push/PR.
- `.github/dependabot.yml` couvre pip à la racine et GitHub Actions, chaque semaine.
- `worker/package.json` déclare un script de test et Node >=22, mais aucune dépendance `dependencies`/`devDependencies`. Ne pas ajouter un gestionnaire npm Dependabot sans manifeste de dépendances réel.
- `requirements.txt` utilise des bornes minimales, pas un lockfile. L'audit pip-audit du run PR #111 n'a pas démarré ; les vulnérabilités des dépendances Python restent donc non vérifiées dans ce cycle.
- Les résultats CodeQL et Gitleaks verts concernent le SHA de la PR testée, pas une certification générale de `main`.

## Disponibilité du site
- URL déclarée dans README : https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html
- La vérification indépendante via le navigateur de recherche n'a pas pu ouvrir cette URL (erreur interne d'accès). Je ne revendique donc pas de disponibilité HTTP actuelle.
- Les tests navigateur locaux de la PR #111 sont verts ; ils ne prouvent pas que GitHub Pages et ses ressources sont joignables depuis Internet.

## Veille publique — 15 décembre 2026
- CERT-FR, bulletin du 14 décembre (semaine 50) : signale notamment des vulnérabilités activement exploitées affectant Microsoft .NET/IIS et Fortinet FortiManager/FortiAnalyzer, ainsi qu'une vulnérabilité Cisco Secure Email Gateway. Ces alertes ne démontrent aucune exposition de Zyveriq ; elles rappellent l'importance de maintenir les composants réellement utilisés et d'éviter les conclusions sans inventaire.
  Source : https://cert.cyber.gouv.fr/actualite/CERTFR-2026-ACT-052/
- CERT-FR a également publié le 14 décembre un avis concernant Xen (CERTFR-2026-AVI-1737). Cela ne signifie pas que le dépôt utilise Xen.
  Source : https://www.cert.cyber.gouv.fr/avis/
- Pour les tendances IA et gaming, aucune annonce vérifiée et directement exploitable dans ce cycle ne justifie d'ajouter une fonctionnalité au dépôt. Priorité à la qualité éditoriale, à la provenance des sources et à la distinction entre annonces officielles et rumeurs.

## Action de maintenance de ce cycle
- Correction ciblée de l'ordre des imports dans `tests/test_security_automation_config.py` sur la branche dédiée `audit/zyveriq-maintenance-2026-12-14`, pour traiter le diagnostic Ruff I001 sans toucher au comportement applicatif.
- Le test de non-régression concernant la portée du garde d'authentification reste volontairement ouvert jusqu'à clarification de l'intention de sécurité de `documentaire-test.html`.
- Les workflows doivent être relancés après le commit pour confirmer Ruff, Bandit et pip-audit ; aucune réussite n'est présumée avant les résultats.

## Validations obligatoires avant étapes sensibles
Avant toute étape juridique, traitement de données de mineurs, publication publique, ou activation de messages/vidéos : validation préalable d'un parent/tuteur et d'un professionnel compétent. Une revue technique ne remplace ni avis juridique, ni validation parentale, ni test réel des fournisseurs.

---
Compte rendu technique daté du 15 décembre 2026.
