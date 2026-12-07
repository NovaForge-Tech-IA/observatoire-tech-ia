# Configuration Logto — Zyveriq

## Application navigateur

L'application Logto **ZYVERIQ** est une SPA (client public). Les paramètres connus sont intégrés dans `site/auth-config.js` :
- Endpoint : `https://1669gw.logto.app/`
- Application ID : `qq99i86exo8gmfriu34r3`

Ces valeurs sont publiques. Aucun secret client ne doit être ajouté au navigateur ou au dépôt.

## URI à autoriser dans Logto

La page de compte gère le retour de connexion. Ajouter exactement :
- URI de redirection : `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/compte.html`
- URI après déconnexion : `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/compte.html`
- Origine autorisée : `https://novaforge-tech-ia.github.io`

Conserver temporairement l'ancienne URI `https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html` si elle a déjà été enregistrée. Ne pas utiliser de joker. Ne pas ajouter de domaines inconnus.

## Flux navigateur

- Le site utilise le SDK officiel `@logto/browser` version 3.1.2 via jsDelivr.
- Le flux SPA utilise les mécanismes OIDC/PKCE du SDK Logto.
- Les mots de passe sont saisis uniquement sur l'interface hébergée par Logto.
- Le SDK gère le retour sur `compte.html`, la session et la déconnexion.
- Le bouton de création de compte demande `firstScreen: 'register'` au SDK Logto.
- L'interface n'affiche pas d'adresse e-mail ni de jeton.

## API Cloudflare — étape distincte non terminée

Le Worker sait vérifier des jetons RS256 et ES384 via JWKS HTTPS. Pour connecter réellement le compte à l'API :
1. Créer une ressource API dans Logto avec un identifiant stable.
2. Ajouter cette ressource au client navigateur.
3. Renseigner exactement son identifiant dans `AUTH_AUDIENCE` côté Worker.
4. Renseigner `AUTH_ISSUER` et `AUTH_JWKS_URL` à partir de la découverte OIDC réelle.
5. Tester un jeton émis pour cette ressource, puis tester les refus (mauvaise audience, jeton expiré, absence de jeton).
6. Configurer les variables Cloudflare sans les publier dans Git.

Aucune audience API n'est inventée dans le code. Tant que cette étape n'est pas faite, la connexion Logto peut établir une session, mais aucune fonction protégée ne doit être activée.

## Fournisseurs et e-mails

Google, Microsoft, Apple et l'e-mail ne sont disponibles que si les connecteurs et politiques correspondants sont activés et vérifiés dans le tenant. Les messages de bienvenue et la récupération de compte dépendent des modèles et du fournisseur d'e-mail configurés dans Logto. Tester la livraison avant toute ouverture publique.

## Références officielles

- Démarrage Vanilla JS : https://docs.logto.io/quick-starts/vanilla-js
- Validation des jetons : https://docs.logto.io/authorization/validate-access-tokens
- Clés de signature : https://docs.logto.io/developers/signing-keys

## État de livraison

Le frontend Logto est préparé dans cette branche. Il ne sera considéré opérationnel qu'après :
- enregistrement des URI exactes dans Logto ;
- exécution du test réel de connexion/déconnexion ;
- création et validation de la ressource API ;
- configuration du Worker ;
- revue des protections et de la politique de données.

Aucune fusion, migration D1, modification des variables de production, déploiement Cloudflare ou publication publique n'est effectuée par ce changement.
