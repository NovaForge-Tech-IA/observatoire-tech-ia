# Configuration Logto — Zyveriq

## Application SPA et API resource

- Endpoint : `https://1669gw.logto.app/`
- Application ID : `qq99i86exo8gmfriu34r3`
- API resource identifier à créer dans Logto : `https://zyveriq-api.ahmedgeu1277.workers.dev`
- Le même identifiant est utilisé comme audience côté Worker (`AUTH_AUDIENCE`).
- Aucun secret client n'est utilisé dans l'application SPA.

## URI à autoriser

Ajouter exactement les URI de redirection et de déconnexion suivantes :
- `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html`
- `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/compte.html`
- `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/clubs.html`
- `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/moderation.html`

Origine autorisée : `https://novaforge-tech-ia.github.io`.

Ne pas utiliser de joker. Conserver temporairement l'ancienne URI d'accueil déjà enregistrée si elle est encore utilisée.

## Flux navigateur

Le site utilise `@logto/browser@3.1.2` via jsDelivr et le fichier partagé `site/logto-auth.js`.
- Connexion : `firstScreen: "sign_in"`.
- Inscription : `firstScreen: "register"`.
- Retour OIDC/PKCE traité par le SDK sur la page qui a lancé la connexion.
- Les jetons d'accès sont demandés pour la ressource API ci-dessus via `getAccessToken(resource)`.
- Les mots de passe sont saisis uniquement sur l'interface hébergée par Logto.

## Configuration Worker nécessaire

La découverte OIDC doit confirmer les valeurs exactes :
- `AUTH_ISSUER` : `https://1669gw.logto.app/oidc`
- `AUTH_JWKS_URL` : `https://1669gw.logto.app/oidc/jwks`
- `AUTH_AUDIENCE` : `https://zyveriq-api.ahmedgeu1277.workers.dev`

Le Worker Cloudflare possède déjà le binding D1 `DB`, mais les variables d'authentification ne sont pas encore configurées. Les définir seulement après création et vérification de la ressource API.

## État Cloudflare observé en lecture seule

- Worker `zyveriq-api`, sous-domaine `ahmedgeu1277`.
- D1 `zyveriq-main` : schéma initial et 6 défis publics.
- Les migrations communautaires 0004 à 0009 ne sont pas appliquées.
- Les variables `AUTH_ISSUER`, `AUTH_AUDIENCE`, `AUTH_JWKS_URL` ne sont pas configurées.

Aucune migration, modification de secret, publication GitHub Pages ou mise à jour Cloudflare ne doit être effectuée automatiquement. Suivre `PRODUCTION_MIGRATION_RUNBOOK.md` et obtenir une validation humaine explicite avant toute écriture en production.
