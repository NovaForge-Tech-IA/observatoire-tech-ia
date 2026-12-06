# ZYVERIQ — préparation des migrations D1 en production

> **État : précontrôle terminé, migrations non exécutées.** Ce document prépare la procédure ; il n'autorise ni migration, ni déploiement. Toute exécution nécessite l'accord explicite du propriétaire du projet et la supervision de l'adulte responsable du compte Cloudflare.

## 1. Base ciblée

- Nom : `zyveriq-main`
- Identifiant : `b11a746c-626a-4389-ae31-4d53d4de8cd9`
- Compte Cloudflare : `a21cddfce79440a5b5a42df3c2415c7b`
- Région d'exécution observée : `EEUR`
- Juridiction : `eu`
- Stockage : `production`
- Configuration : `worker/wrangler.jsonc`
- Dossier des migrations : `worker/migrations/`

## 2. État de la base observé en lecture seule — 6 décembre 2026

Contrôle effectué avec les opérations D1 de lecture seule (métadonnées, `SELECT`, `PRAGMA`). Les réponses SQL indiquaient `changed_db: false` et `rows_written: 0`.

- Les tables du schéma initial sont présentes et leurs définitions correspondent aux migrations initiales.
- Les six défis publics sont présents.
- `users`, `clubs`, `club_members`, `challenge_submissions` et `points_ledger` sont vides ; aucun compte, club, adhésion, participation ou point personnel n'est à migrer.
- `feedback_comments` et `feedback_ratings` existent déjà.
- La table de suivi `d1_migrations` est absente : Wrangler considérera donc les migrations du dossier comme non appliquées.
- Les colonnes `users.role`, `challenge_submissions.submission_text` et `challenge_submissions.club_id` sont absentes.
- Les tables `challenge_proposals` et `club_points_ledger` sont absentes.
- Le schéma de base observé correspond aux structures créées par `0001_initial_schema.sql` ; les créations initiales et index utilisent `IF NOT EXISTS`, et les défis sont insérés avec `INSERT OR IGNORE`.

**Bookmark Time Travel relevé lors de cet audit :**

`00000094-00000000-00005139-a9925ce77c44067a5981e4718f49760b`

Ce bookmark a été relu le 6 décembre 2026 lors du précontrôle complémentaire. Il est une référence d'audit, pas une instruction de restauration. En relever un nouveau immédiatement avant toute opération réelle ; un bookmark peut évoluer même sans écriture SQL de l'application.

## 3. Migrations attendues

Les huit fichiers présents dans la branche sont :

1. `0001_initial_schema.sql` — tables principales et index.
2. `0002_seed_public_challenges.sql` — six défis publics ; insertion idempotente.
3. `0003_public_feedback.sql` — avis et évaluations.
4. `0004_challenge_submission_text.sql` — texte privé des participations.
5. `0005_moderation_roles.sql` — rôle de modération et index anti-double attribution des points.
6. `0006_challenge_proposals.sql` — propositions de défis en attente de modération.
7. `0007_club_points_ledger.sql` — registre séparé des points collectifs.
8. `0008_submission_club_attribution.sql` — attribution facultative d'une participation à un seul club dont le membre fait partie.
9. `0009_api_action_limits.sql` — stockage D1 des limites de créations communautaires par compte.

Comme `d1_migrations` n'existe pas, Wrangler peut présenter les huit migrations comme non appliquées, y compris les trois premières dont les objets existent déjà. C'est cohérent avec l'état inspecté : les créations initiales utilisent `IF NOT EXISTS` et le seed utilise `INSERT OR IGNORE`. Cela ne dispense pas de contrôler le schéma avant l'exécution.

## 4. Préparation et sauvegarde

Depuis le dossier `worker/` :

```sh
npx wrangler whoami
npx wrangler d1 info zyveriq-main --config wrangler.jsonc
npx wrangler d1 time-travel info zyveriq-main --config wrangler.jsonc
```

Vérifier le compte, le nom, l'identifiant et `version: production`. Noter le nouveau bookmark immédiatement avant l'opération.

D1 Time Travel est automatique sur les bases utilisant le stockage production. Sa fenêtre de restauration dépend du forfait (7 jours sur Workers Free, 30 jours sur Workers Paid). Une restauration remplace la base entière ; ce n'est pas une simple annulation de migration. Ne jamais lancer une restauration dans le cadre de cette procédure.

L'export SQL complet n'est pas lancé ici : Cloudflare indique qu'un export en cours peut rendre la base indisponible jusqu'à la fin de l'opération. Si un export indépendant est jugé nécessaire, il doit faire l'objet d'une fenêtre et d'une validation distinctes.

## 5. Précontrôle obligatoire — lecture seule

Toujours depuis `worker/` :

```sh
npx wrangler d1 migrations list zyveriq-main --remote --config wrangler.jsonc
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "PRAGMA table_info(users);"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "PRAGMA table_info(challenge_submissions);"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
```

**Arrêter sans appliquer quoi que ce soit** si :
- le compte, la base ou l'identifiant ne correspondent pas ;
- `role`, `submission_text` ou `club_id` sont déjà présents alors que le suivi des migrations est toujours absent ;
- les tables initiales ou leurs colonnes diffèrent du schéma vérifié ;
- les migrations locales ne sont pas exactement les huit fichiers listés ci-dessus ;
- Wrangler annonce une migration inattendue ou un résultat différent de l'état attendu.

Ne pas créer manuellement `d1_migrations`, ne pas marquer des migrations comme appliquées à la main et ne pas supprimer/recréer la base.

## 6. Exécution — uniquement après autorisation explicite

La commande prévue est :

```sh
npx wrangler d1 migrations apply zyveriq-main --remote --config wrangler.jsonc
```

Elle doit être lancée manuellement dans un terminal interactif, jamais dans un workflow CI, un script automatique ou avec `--yes`. Lire le récapitulatif Wrangler avant toute confirmation. Si la liste n'est pas exactement celle attendue, répondre non et arrêter.

Cloudflare indique que Wrangler capture une sauvegarde après l'application des migrations. Cela ne remplace ni le contrôle du bookmark, ni une décision humaine sur la restauration.

## 7. Contrôles après migration — lecture seule

```sh
npx wrangler d1 migrations list zyveriq-main --remote --config wrangler.jsonc
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "PRAGMA table_info(users);"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "PRAGMA table_info(challenge_submissions);"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('d1_migrations','challenge_proposals','club_points_ledger') ORDER BY name;"
npx wrangler d1 execute zyveriq-main --remote --config wrangler.jsonc --command "SELECT COUNT(*) AS challenges FROM challenges;"
```

Vérifier les huit migrations dans le suivi, la présence de `users.role`, `challenge_submissions.submission_text` et `challenge_submissions.club_id`, les deux nouvelles tables et les six défis publics. Conserver les sorties de contrôle sans exposer de données personnelles.


## 8. Limitation des créations communautaires et premier administrateur

La migration `0009_api_action_limits.sql` ajoute une table de compteurs atomiques par compte et type d'action. Le Worker limite actuellement :
- création de clubs : 2 par compte et par fenêtre de 24 heures ;
- propositions de défis : 3 par compte et par fenêtre de 24 heures.

Les réponses dépassant la limite renvoient HTTP 429 et un en-tête `Retry-After`. Ces limites ralentissent les abus depuis un même compte ; elles ne remplacent pas une règle Cloudflare de limitation de débit au niveau réseau contre la création de comptes multiples ou les attaques distribuées.

Pour attribuer le premier rôle administrateur, le Worker accepte un secret Cloudflare nommé `INITIAL_ADMIN_AUTH_SUBJECT`. Sa valeur doit être exactement le claim `sub` du fournisseur d'identité du compte administrateur initial. Lors de sa première requête à une route de modération, une mise à jour SQL atomique n'accorde le rôle `admin` que si :
- le compte correspondant existe et est actif ;
- il possède encore le rôle `member` ;
- aucun compte ne possède déjà le rôle `admin` ou `moderator`.

Après avoir vérifié que le bon compte a reçu le rôle administrateur, supprimer immédiatement ce secret Cloudflare. Ne jamais placer sa valeur dans Git, dans `wrangler.jsonc`, dans un ticket ou dans Box. Ne pas configurer ce secret ni exécuter la migration en production sans validation explicite du propriétaire du compte et supervision de l'adulte responsable.

## 9. Limites de cette préparation

- Aucun SQL d'écriture n'a été exécuté sur la production pendant cet audit.
- Aucune migration n'a été appliquée.
- Aucun Worker ni site n'a été déployé.
- Au précontrôle complémentaire du 6 décembre 2026, la base a été relue sans écriture : métadonnées `version: production`, juridiction `eu`, région `EEUR` ; `d1_migrations`, `challenge_proposals` et `club_points_ledger` sont absentes ; `users.role`, `challenge_submissions.submission_text` et `challenge_submissions.club_id` sont absentes ; six défis existent. Les comptes, clubs, adhésions, participations et points personnels sont à zéro. Les requêtes indiquaient `changed_db: false` et `rows_written: 0`.
- Les tests GitHub du commit contrôlé `13d449b4bebce67a433323a843ae1138d0d25c59` sont verts pour le Worker et les contrôles navigateur. Le contrôle du site déjà publié est `skipped`, donc cela ne prouve pas l'état de la production.
- La PR #91 est toujours ouverte, en brouillon et non fusionnée.
- Ces migrations ne configurent pas Auth0 et ne rendent pas les emails de connexion/récupération opérationnels. L'authentification doit être configurée et testée séparément avant d'annoncer le service comme prêt.
- Aucun retour arrière SQL automatique n'est fourni. Une restauration Time Travel est une opération distincte, destructive pour les écritures postérieures au point choisi, et nécessite une décision explicite et un accompagnement adulte.

## 10. Documentation officielle

- Migrations D1 : https://developers.cloudflare.com/d1/reference/migrations/
- Commandes Wrangler D1 : https://developers.cloudflare.com/d1/wrangler-commands/
- Time Travel et sauvegardes : https://developers.cloudflare.com/d1/reference/time-travel/
- Export/import D1 : https://developers.cloudflare.com/d1/best-practices/import-export-data/
