# Complément à la revue Zyveriq — 15 décembre 2026

## PR #112 — résultats CI retrouvés
- Analyse avancée run 49299184619 : succès global (Ruff/Bandit/pip-audit/Gitleaks/CodeQL et navigateur inclus dans ce workflow, selon ses jobs ; les détails des sous-jobs n'ont pas tous été récupérés ici).
- Tests automatiques run 49299184676 : échec. 304 tests exécutés, 1 échec : `test_account_is_required_before_all_application_pages`.
- Même diagnostic que sur PR #111 : le test attend `src="./auth-guard.js"` dans `documentaire-test.html`, mais cette page ne contient pas ce script. Le problème est donc transversal au test existant et non introduit par la scène 3D de la PR #112.
- La correction doit clarifier explicitement si `documentaire-test.html` est une page publique de test ou une page applicative réservée aux comptes, puis adapter soit la page, soit le périmètre du test. Aucun changement de contrôle d'accès n'est appliqué par supposition.

## PR #111 — après correctif Ruff
- Le correctif de tri des imports a été poussé sur la branche dédiée, commit de fichier `d396e59a6e813523b15bb3456d86fed602d63922`.
- Le compte rendu daté a été ajouté au dépôt, commit `9ccb4546455d41b6b32a394975bd79bf04d89a5e`.
- Au contrôle suivant, le workflow avancé run `49490949695` était encore en file d'attente ; aucun résultat vert post-correctif n'est revendiqué.
- La PR #111 reste ouverte et en brouillon. Aucune fusion n'a eu lieu.

## Conclusion
La scène d'accueil 3D de la PR #112 passe l'analyse avancée, mais la suite complète demeure bloquée par un test de politique d'authentification dont la portée doit être clarifiée. Le site public n'a pas pu être vérifié indépendamment à cet instant. Ne pas fusionner ni publier avant correction testée et revue humaine.
