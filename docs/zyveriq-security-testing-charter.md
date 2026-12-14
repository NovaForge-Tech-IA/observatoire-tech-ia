# Zyveriq — charte de tests de sécurité et de résistance

Statut : plan de test préparatoire. Aucun test destructif ni test de charge n'est autorisé sur la production par ce document.

## Objectifs

- Identifier les vulnérabilités avant l'ouverture publique.
- Vérifier les contrôles d'accès, les quotas, la confidentialité et la résilience.
- Corriger, retester et conserver une trace des résultats.

## Périmètre autorisé

- Environnement de préproduction isolé, créé pour les tests.
- Comptes, données et fichiers entièrement synthétiques.
- Routes API et fonctions explicitement incluses dans le scénario de test.
- Tests automatisés exécutés à faible intensité d'abord, puis montée en charge contrôlée.

## Interdictions

- Aucun déni de service, flood ou stress test sur le site public ou l'API de production.
- Aucun test sur des services tiers, comptes ou infrastructures qui ne sont pas explicitement autorisés.
- Aucun accès aux données réelles d'utilisateurs, extraction de données, publication de données, suppression massive ou modification destructive.
- Aucun phishing, malware, persistance, vol de session ou tentative de contourner des systèmes tiers.
- Aucun test non annoncé ou sans fenêtre de test, responsable et moyen d'arrêt.

## Plan de test

1. Revue statique : dépendances, secrets accidentels, permissions, configuration et code.
2. Tests d'authentification : sessions expirées, jetons invalides, accès anonyme et séparation des comptes.
3. Autorisations : vérifier qu'un compte ne peut lire ou modifier les ressources d'un autre.
4. Quotas : limites par IP, compte, appareil/session, endpoint et réserve commune ; vérifier les courses concurrentes, les réinitialisations et les réponses 429/Retry-After.
5. Anti-automatisation : comportement anormal, création répétée de comptes, appels répétitifs et contournement de limites, uniquement avec des identités de test.
6. Fichiers et médias : formats, tailles, durée, quotas, suppression et absence d'accès public non autorisé.
7. Confidentialité : absence de secrets et de données personnelles dans les journaux, erreurs, caches et réponses API.
8. Résilience en préproduction : montée en charge progressive avec paliers, surveillance des erreurs, latence, CPU, mémoire, coûts et saturation.
9. Reprise : vérifier les sauvegardes, restauration, limitation d'urgence et procédure d'incident.
10. Correction et régression : chaque faille confirmée reçoit un ticket, une correction, un test de non-régression et une nouvelle revue.

## Règles d'arrêt immédiat

Arrêter le test si l'un des événements suivants survient :

- impact sur la production ou un service tiers ;
- apparition de données réelles ou accès inter-comptes ;
- hausse inattendue des coûts, erreurs ou latence ;
- indisponibilité, perte de données ou doute sur le périmètre ;
- absence de supervision ou de bouton d'arrêt.

## Conditions d'un test public par des volontaires

Avant toute invitation, publier un périmètre écrit et une fenêtre horaire, obtenir l'accord du responsable légal/administrateur du service, fournir un environnement de préproduction, créer des comptes jetables, fixer des plafonds de charge et un contact de signalement privé. Les volontaires doivent s'en tenir strictement à ce périmètre. Aucun test de disponibilité ou déni de service sur la production.

## Gestion des découvertes

- Signaler en privé avec étapes minimales de reproduction, impact observé et horodatage.
- Ne pas publier de détails exploitables avant correction et validation.
- Ne pas collecter ni conserver de données d'autres utilisateurs.
- Classer les problèmes par gravité, corriger, vérifier et documenter la clôture.

## Conditions de lancement

Aucune ouverture publique des messages privés, vidéos membres ou fonctions coûteuses tant que les contrôles d'accès, quotas, signalements, blocages, modération, suppression, surveillance et procédure d'incident ne sont pas testés et revus. Les tests de préproduction ne garantissent jamais l'absence de vulnérabilités.
