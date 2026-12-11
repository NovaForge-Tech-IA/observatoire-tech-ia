# Zyveriq — procédure de validation des migrations D1

> Cette procédure est une préparation. Elle n'autorise aucune écriture distante. Toute opération sur la base de production exige une validation humaine explicite et la supervision du propriétaire du compte Cloudflare.

## Cible déclarée

- Worker : `zyveriq-api`
- D1 : `zyveriq-main`
- Identifiant D1 déclaré dans `worker/wrangler.jsonc` : `b11a746c-626a-4389-ae31-4d53d4de8cd9`
- Dossier des migrations : `worker/migrations/`

## État de cette branche

La branche `integration/zyveriq-consolidation` part de `main` et utilise :

1. `0001_initial_schema.sql`
2. `0002_community_api.sql`
3. `0002_seed_public_challenges.sql`
4. `0003_public_feedback.sql`
5. `0004_consolidated_community_features.sql`

Attention : `0002_community_api.sql` crée déjà `challenge_submissions.submission_text`, `club_members.membership_status` et `api_rate_limits`. La migration consolidée ne réajoute aucune de ces colonnes ou tables. Ne pas copier la migration historique `0004_challenge_submission_text.sql` de la PR #92 ni `0004_user_blocks.sql` de la PR #108 dans cette branche : leurs fonctions sont regroupées dans la migration `0004_consolidated_community_features.sql`.

La migration consolidée ajoute :
- `users.role` ;
- `challenge_proposals` ;
- `club_points_ledger` ;
- `challenge_submissions.club_id` ;
- `api_action_limits` ;
- `user_blocks`.

## Test local obligatoire

Depuis `worker/`, dans un environnement local jetable :

```sh
npx wrangler d1 migrations apply zyveriq-main --local --config wrangler.jsonc
```

Puis exécuter les tests du Worker et vérifier les tables et colonnes créées. Ne pas réutiliser une base locale contenant des migrations partielles sans l'avoir inspectée.

## Précontrôle distant — lecture seule uniquement

Avant toute demande d'opération distante, vérifier l'identité du compte et de la base :

```sh
npx wrangler whoami
npx wrangler d1 info zyveriq-main --config wrangler.jsonc
npx wrangler d1 migrations list zyveriq-main --remote --config wrangler.jsonc
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "PRAGMA table_info(users);"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "PRAGMA table_info(challenge_submissions);"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
```

Arrêter immédiatement si le compte, l'identifiant D1, le schéma ou la liste des migrations diffèrent des attentes. Ne pas créer manuellement `d1_migrations`, ne pas marquer des migrations comme appliquées à la main et ne pas supprimer/recréer la base.

## Production — aucune exécution automatique

La commande de migration distante n'est fournie qu'à titre de référence et ne doit pas être exécutée par cette branche :

```sh
npx wrangler d1 migrations apply zyveriq-main --remote --config wrangler.jsonc
```

Elle nécessite une validation explicite du propriétaire du compte, un précontrôle actualisé et une personne responsable devant le terminal pour lire et confirmer chaque étape. Ne jamais l'exécuter dans CI, un script automatique ou avec une confirmation forcée.

## Contrôles après une éventuelle opération autorisée

Vérifier en lecture seule :
- la présence de toutes les migrations attendues dans le suivi D1 ;
- `users.role` ;
- `challenge_submissions.submission_text` et `challenge_submissions.club_id` ;
- `challenge_proposals`, `club_points_ledger`, `api_action_limits`, `user_blocks` ;
- la conservation des défis publics et des données existantes.

Aucun SQL distant, aucun secret Cloudflare, aucun Worker de production et aucun site public n'ont été modifiés par cette branche.
