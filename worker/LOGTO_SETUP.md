# Configuration Logto — Zyveriq

## Application SPA et ressource API

Les valeurs publiques utilisées par le site sont définies dans `site/auth-config.js` :

- Endpoint Logto : `https://1669gw.logto.app/`
- Application ID : `qq99i86exo8gmfriu34r3`
- Ressource API : `https://zyveriq-api.ahmedgeu1277.workers.dev`
- Audience attendue par le Worker : exactement la même ressource API.

Aucun secret client ne doit être placé dans le JavaScript du navigateur. Les mots de passe sont saisis uniquement sur l'interface hébergée par Logto.

## URI à autoriser dans Logto

Ajouter exactement les URI de redirection et de déconnexion suivantes, sans joker :

- `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html`
- `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/compte.html`
- `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/clubs.html`
- `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/moderation.html`

Origine du site : `https://novaforge-tech-ia.github.io`.

La page Communauté redirige les visiteurs non connectés vers `compte.html`. La page Région et la page Sécurité restent publiques.

## Flux navigateur

- SDK : `@logto/browser@3.1.2`, chargé depuis jsDelivr.
- Connexion : `firstScreen: "sign_in"`.
- Inscription : `firstScreen: "register"`.
- Le SDK traite le retour OIDC/PKCE sur la page qui a lancé la connexion.
- Les jetons d'accès sont demandés pour la ressource API avec `getAccessToken(resource)`.

## Variables Worker à configurer après validation OIDC

Lire le document de découverte OIDC de l'instance Logto et confirmer les valeurs exactes avant de les saisir :

- `AUTH_ISSUER` : valeur exacte du champ `issuer`.
- `AUTH_JWKS_URL` : valeur exacte du champ `jwks_uri`.
- `AUTH_AUDIENCE` : `https://zyveriq-api.ahmedgeu1277.workers.dev`.

Les chemins Logto attendus par la configuration actuelle sont `https://1669gw.logto.app/oidc` et `https://1669gw.logto.app/oidc/jwks`, mais ils doivent être confirmés dans la découverte OIDC avant toute configuration.

Ne pas placer ces valeurs dans le code source si elles sont des secrets. Les variables de Worker se configurent dans Cloudflare. Aucun secret ni aucune variable de production n'a été modifié par cette branche.

## Premier administrateur

Le Worker peut attribuer le premier rôle administrateur à l'identifiant exact du claim `sub` fourni par Logto, au moyen du secret Cloudflare `INITIAL_ADMIN_AUTH_SUBJECT`. N'utiliser ce mécanisme qu'après validation du compte concerné. Supprimer le secret dès que le rôle a été attribué et vérifié.

## Vérification avant ouverture publique

1. Confirmer les URI de redirection et de déconnexion dans Logto.
2. Confirmer la découverte OIDC et l'audience.
3. Configurer les variables Worker et le rôle administrateur sous supervision du propriétaire du compte.
4. Tester inscription, connexion, déconnexion, renouvellement du jeton et accès refusé sans jeton sur un environnement de test.
5. Vérifier qu'un jeton destiné à une autre audience est refusé.
6. Ne pas annoncer la connexion comme opérationnelle avant un vrai test navigateur et API.
