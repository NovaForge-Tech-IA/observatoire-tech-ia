# Zyveriq — procédure de migration D1 en production

> **Statut : préparée, non exécutée.** Ne lancer aucune commande de migration sans validation explicite du propriétaire du projet et de l'adulte responsable du compte Cloudflare.

## Cible vérifiée

- Base : `zyveriq-main`
- Environnement : D1 production
- Identifiant D1 : `b11a746c-626a-4389-ae31-4d53d4de8cd9`
- Configuration : `worker/wrangler.jsonc`
- Répertoire des migrations : `worker/migrations/`

## État observé en lecture seule le 6 décembre 2026

- Les tables principales existent déjà.
- Les six défis publics existent déjà.
- La table `d1_migrations` n'existe pas encore : Wrangler peut donc considérer les huit fichiers comme non appliqués.
- Les colonnes `challenge_submissions.submission_text` et `users.role` sont absentes.
- Les tables de commentaires/avis existent déjà.
- Les tables `users`, `clubs`, `club_members`, `challenge_submissions`, `points_ledger`, `moderation_reports`, `feedback_comments` et `feedback_ratings` ne contiennent actuellement aucune ligne.
- Les migrations ont été exécutées avec succès sur une base locale éphémère dans GitHub Actions : les migrations locales appliquées ; les tests Worker ont révélé des échecs et doivent être relancés après correction.

## Préparation et sauvegarde

1. Vérifier le compte et la base cible avec `npx wrangler whoami` et `npx wrangler d1 info zyveriq-main --config wrangler.jsonc`.
2. Consulter la documentation D1 Time Travel et vérifier que la base utilise le stockage production.
3. Capturer et conserver le bookmark courant avec `npx wrangler d1 time-travel info zyveriq-main --config wrangler.jsonc`. Le bookmark relevé lors du contrôle initial est conservé dans le journal d'exécution de cette tâche ; en relever un nouveau immédiatement avant la migration.
4. Ne pas effectuer de restauration Time Travel pendant cette procédure. Une restauration remplace les données de la base.

D1 Time Travel est activé automatiquement sur les bases compatibles. La rétention annoncée par Cloudflare dépend du forfait (7 jours sur Workers Free, 30 jours sur Workers Paid). La procédure d'application des migrations crée également une sauvegarde selon la documentation Wrangler.

## Précontrôle obligatoire

Depuis le dossier `worker/`, avec la version Wrangler 4 du projet :

```sh
npx wrangler d1 migrations list zyveriq-main --remote --config wrangler.jsonc
```

Vérifier que la liste correspond aux huit fichiers ci-dessous et qu'aucune migration inattendue n'est présente :

- `0001_initial_schema.sql`
- `0002_seed_public_challenges.sql`
- `0003_public_feedback.sql`
- `0004_challenge_submission_text.sql`
- `0005_moderation_roles.sql`
- `0006_challenge_proposals.sql`
- `0007_club_points_ledger.sql`
- `0008_submission_club_attribution.sql`

Les migrations `0001` à `0003` créent le schéma initial, les défis et les tables d'avis. Les migrations `0004` et `0005` ajoutent les colonnes et protections de modération ; `0006` ajoute les propositions de défis, `0007` crée un registre distinct pour les points collectifs et `0008` relie facultativement une participation à un seul club membre.

**Arrêter la procédure** si les colonnes `submission_text` ou `role` sont déjà présentes, si le schéma diffère de l'état inspecté, ou si la liste des huit migrations ne correspond pas à cet état.

## Exécution — uniquement après autorisation explicite

```sh
npx wrangler d1 migrations apply zyveriq-main --remote --config wrangler.jsonc
```

Lire attentivement le résumé Wrangler et confirmer manuellement uniquement si la base affichée est bien `zyveriq-main` et si les huit migrations attendues sont celles qui seront appliquées. Ne pas utiliser `--yes` ni lancer cette commande automatiquement en CI.

## Vérifications après migration

```sh
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "PRAGMA table_info(challenge_submissions);"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "PRAGMA table_info(users);"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "SELECT COUNT(*) AS challenges FROM challenges;"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "SELECT name FROM sqlite_master WHERE type='table' AND name='d1_migrations';"
```

Confirmer la présence de `submission_text`, `role`, de la table `d1_migrations` et des six défis. Vérifier aussi la liste des migrations appliquées avec `migrations list --remote`.

## Limites et retour arrière

- Aucun retour arrière SQL automatique n'est prévu dans les fichiers de migration.
- En cas d'incident, arrêter les écritures et diagnostiquer avant toute action.
- Time Travel permet une restauration à un état antérieur, mais cette opération remplace la base entière et doit être décidée séparément après sauvegarde/évaluation des écritures intervenues depuis.
- Ne pas supprimer ni recréer la base pour corriger une migration.
- L'export SQL complet peut rendre la base indisponible pendant l'opération selon la documentation Cloudflare ; ne pas le lancer sans fenêtre de maintenance et accord explicite.

## Références officielles

- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/d1/reference/time-travel/
- https://developers.cloudflare.com/d1/wrangler-commands/
- https://developers.cloudflare.com/d1/best-practices/import-export-data/


## Migration 0007 — registre des points collectifs des clubs

Cette migration crée `club_points_ledger`, séparé de `points_ledger`. Le total collectif d'un club ne reprend donc plus les points personnels de ses membres. Aucun ancien point personnel n'est transféré vers un club. Tant qu'aucun flux d'attribution propre aux clubs n'est activé, le total collectif reste à zéro.

Appliquer uniquement après sauvegarde D1, validation de la PR et approbation explicite du propriétaire du compte ; ne jamais exécuter sur la production dans le cadre des tests.

## Migration 0008 — attribution d’une participation à un club

Cette migration ajoute `challenge_submissions.club_id`, facultatif et limité à un club. L’API vérifie que le participant est membre du club au moment de l’envoi. À l’approbation, le Worker crédite séparément `points_ledger` (personnel) et `club_points_ledger` (collectif). Une participation sans club ne crédite que le membre ; un refus ne crédite personne. Aucun point ancien n’est déplacé.

## Migration 0008 — attribution d’une participation à un club

Cette migration ajoute `challenge_submissions.club_id`, facultatif et limité à un club. L’API vérifie que le participant est membre du club au moment de l’envoi. À l’approbation, le Worker crédite séparément `points_ledger` (personnel) et `club_points_ledger` (collectif). Une participation sans club ne crédite que le membre ; un refus ne crédite personne. Aucun point ancien n’est déplacé.

## Migration 0008 — attribution d’une participation à un club

Cette migration ajoute `challenge_submissions.club_id`, facultatif et limité à un club. L’API vérifie que le participant est membre du club au moment de l’envoi. À l’approbation, le Worker crédite séparément `points_ledger` (personnel) et `club_points_ledger` (collectif). Une participation sans club ne crédite que le membre ; un refus ne crédite personne. Aucun point ancien n’est déplacé.

## Migration 0006 — propositions de défis communautaires

Cette migration crée `challenge_proposals`. Les propositions sont privées et restent en attente jusqu’à une décision d’un compte `moderator` ou `admin`. Une approbation publie un défi de 30 jours avec 20 points. Appliquer uniquement après sauvegarde D1, validation de la PR et approbation explicite du propriétaire du compte ; ne jamais exécuter sur la production dans le cadre des tests.
