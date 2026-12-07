# Configuration Logto — Zyveriq

## Décision

Logto est le fournisseur d'identité retenu pour la suite de l'intégration. Ce document prépare la configuration ; il ne signifie pas que le parcours de connexion du site est déjà connecté ou opérationnel.

Le site statique utilise une application SPA Logto. Les mots de passe ne sont jamais collectés par Zyveriq : la connexion, les fournisseurs sociaux et les flux de compte sont gérés par Logto.

## Valeurs publiques nécessaires

Dans Logto Console :

1. Créer une application **Single Page Application (SPA)** nommée `ZYVERIQ`.
2. Dans les paramètres de l'application, relever l'endpoint du tenant et l'Application ID.
3. Créer une ressource API (API resource) pour le Worker Zyveriq. Utiliser exactement le même identifiant de ressource dans l'application et dans `AUTH_AUDIENCE`.
4. Ajouter les URI de redirection exactes du site après que l'URL de production a été confirmée. Ne pas utiliser de joker.
5. Ajouter les URI de déconnexion autorisées exactes.
6. Activer uniquement les méthodes de connexion réellement souhaitées et disponibles dans le tenant.

Ne jamais transmettre de clé privée, secret client, mot de passe, code de vérification ou jeton dans un ticket GitHub ou une conversation.

## Découverte OIDC

À partir de l'endpoint affiché par Logto, la découverte OIDC se trouve à :

```text
https://<endpoint-du-tenant>/oidc/.well-known/openid-configuration
```

La réponse fournit notamment :

- `issuer` : valeur attendue pour `AUTH_ISSUER`.
- `jwks_uri` : valeur attendue pour `AUTH_JWKS_URL`.

Le point JWKS Logto est généralement `https://<endpoint-du-tenant>/oidc/jwks`. Utiliser les valeurs de la découverte OIDC du tenant, plutôt que de les deviner.

## Validation des jetons côté Worker

Le Worker vérifie côté serveur :

- la signature cryptographique via le JWKS HTTPS ;
- l'algorithme explicitement autorisé (RS256 ou ES384) et la correspondance avec le type de clé ;
- l'émetteur, l'audience, le sujet et l'expiration ;
- le type de jeton JWT attendu.

Logto utilise par défaut des clés EC ; ses clés peuvent être configurées pour RSA. Le code de validation prend donc en charge ES384 (P-384) et RS256. Cette prise en charge technique ne remplace pas un test de bout en bout avec le vrai tenant.

## Variables du Worker

À configurer dans les paramètres Cloudflare du Worker, uniquement après revue :

- `AUTH_ISSUER` : valeur exacte `issuer` de la découverte OIDC.
- `AUTH_AUDIENCE` : identifiant exact de la ressource API créée dans Logto.
- `AUTH_JWKS_URL` : valeur exacte `jwks_uri` de la découverte OIDC.

Ces valeurs sont des paramètres d'identification, pas des secrets. Ne pas les mettre en production avant d'avoir validé l'application SPA, les URI autorisées et les tests.

## État actuel et limites

- Le support serveur ES384/RS256 est préparé dans cette branche avec des tests automatisés.
- Le frontend existant de cette branche contient encore l'ancien adaptateur Auth0 : il doit être remplacé par le SDK officiel `@logto/browser` avant tout test de connexion Logto.
- L'endpoint, l'Application ID et l'identifiant de ressource du vrai tenant ne sont pas encore connus du dépôt.
- Aucun secret, migration D1, déploiement Cloudflare, fusion ou ouverture de l'inscription publique n'a été effectué.
- Aucun compte communautaire ni rôle local ne doit être créé avant la liaison sécurisée entre l'identité Logto et le profil D1.

## Références officielles

- Démarrage Vanilla JS : https://docs.logto.io/quick-starts/vanilla-js
- Validation des jetons : https://docs.logto.io/authorization/validate-access-tokens
- Clés de signature : https://docs.logto.io/developers/signing-keys
