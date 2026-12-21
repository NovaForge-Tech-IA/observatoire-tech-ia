# Contrôle prépublication Zyveriq — branche isolée

## Périmètre
Cette branche est destinée aux corrections et essais avant publication. Elle ne modifie pas `main` et son workflow CI n'a que la permission `contents: read`.

## Contrôles automatisés
- Compilation Python.
- Suite de tests unitaires existante.
- Healthcheck.
- Parsing des JSON de thèmes et d'articles.
- Vérification d'authentification des secrets Groq et Hugging Face, sans génération de texte et sans afficher les secrets.

## Blocages connus à traiter avant toute publication
1. Examiner et corriger les 8 alertes CodeQL (5 path-injection Python, 3 DOM XSS).
2. Remplacer le faux secret de test par une valeur synthétique non ressemblante à un jeton.
3. Évaluer les workflows avec `contents: write` et le push automatique vers `main`; ne pas les exécuter dans le cadre de ce contrôle.
4. Clarifier la politique d'accès public/compte et vérifier la protection serveur, pas seulement la redirection côté navigateur.
5. Comparer les migrations avec le schéma D1 réel. Aucune migration sans export de sauvegarde et test de restauration.
6. Clarifier le déploiement canonique : GitHub Pages ou Cloudflare Pages. L'API Cloudflare ne recensait aucun déploiement Pages au dernier contrôle.
7. Examiner la configuration `fail_open` et les journaux susceptibles de contenir des données personnelles.
8. Vérifier la version du Worker et son commit source; ne pas déployer depuis cette branche.

## Interdictions
- Aucun merge vers `main`.
- Aucun déploiement Pages ou Worker.
- Aucune migration, écriture ou suppression D1.
- Aucun changement de secret, DNS, authentification ou configuration de production.
- Aucun test de charge, déni de service ou test destructif.

## Critère de sortie
Tous les tests applicables passent, les alertes critiques sont corrigées ou explicitement acceptées, les écarts D1 sont résolus avec preuve de sauvegarde/restauration, et un contrôle humain final confirme les parcours essentiels.
