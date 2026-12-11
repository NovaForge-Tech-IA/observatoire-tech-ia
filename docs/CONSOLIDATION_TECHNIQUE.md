# Zyveriq — consolidation technique

## Périmètre
Cette branche de travail part de `main`. Elle sert à intégrer progressivement les fonctions des PR #90, #91, #92, #108 et les correctifs pertinents de #80/#99, sans modifier `main`, sans fusionner de PR et sans déployer.

## Constats confirmés
- Les PR #90, #91, #92 et #108 modifient toutes `worker/src/index.js` ou les tests Worker ; un remplacement direct d'un fichier par une version de PR écraserait des changements d'une autre.
- La branche de la PR #92 dérive de `feat/zyveriq-auth-v1`, pas de `main`.
- Sur `main`, `0002_community_api.sql` ajoute déjà `challenge_submissions.submission_text`, `club_members.membership_status` et `api_rate_limits`.
- La migration #92 `0004_challenge_submission_text.sql` ajouterait donc une colonne déjà présente si elle était appliquée sur `main`.
- La branche #108 ajoute séparément une migration `0004_user_blocks.sql`. Les deux fichiers `0004` des branches ne doivent pas être copiés tels quels dans une même série.
- Les PR #91 et #92 partagent déjà les migrations #92 0004 à 0009 ; elles ne représentent pas deux lots indépendants à appliquer.

## Schéma regroupé
La migration `0004_consolidated_community_features.sql` est basée sur le schéma de `main` et :
- ajoute le rôle de compte ;
- crée les propositions de défis ;
- crée le registre de points collectifs ;
- ajoute l'attribution facultative d'un club aux participations ;
- crée les limites d'actions par compte ;
- crée les relations de blocage entre membres.

Elle ne réajoute PAS `submission_text`, `membership_status` ou `api_rate_limits`, déjà présents dans `main`.

## Sécurité et limites
- Cette migration est destinée à être testée sur une base D1 locale/éphémère avant toute demande de validation.
- Aucune migration distante, aucun secret, aucune variable Cloudflare, aucun Worker de production et aucun site public ne sont modifiés par cette branche.
- Les tests simulés ne remplacent pas un test de bout en bout avec un vrai jeton Logto et une base D1 de test.
- Le blocage ne doit pas être présenté comme global tant que messages, commentaires et contenus ne sont pas filtrés partout.
- Les préférences régionales enregistrées en localStorage ne sont pas synchronisées entre appareils.
- Ne pas fusionner tant que les tests positifs authentifiés, les tests de schéma et les parcours navigateur ne sont pas verts.

## Éléments déjà intégrés dans la branche
- Backend communautaire et authentification JWT RS256.
- Lecture JSON limitée en octets et tests dédiés.
- Limites Cloudflare par IP et par sujet JWT, configurées dans Wrangler.
- Blocage/déblocage des membres, avec filtrage du classement dans les deux sens.
- Pages Compte, Clubs, Modération, Communauté, Sécurité et Préférences internationales.
- Service Worker mis à jour en v22 pour précacher ces pages et leurs scripts.
- Le point d'accès du Worker est harmonisé sur `zyveriq-api.ahmedgeu1277.workers.dev`.

## Prochaines étapes
1. Intégrer le code d'authentification et les routes communautaires sans écraser les protections de requêtes et de limites.
2. Ajouter des tests D1 réalistes pour profils, clubs, adhésions, participations, points, propositions, modération et blocage.
3. Vérifier la configuration Logto et les redirections avec un tenant de test.
4. Exécuter tous les workflows CI de cette branche.
5. Faire une revue manuelle avant toute proposition de fusion.
