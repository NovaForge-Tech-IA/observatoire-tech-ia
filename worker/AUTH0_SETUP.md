# Authentification ZYVERIQ — préparation Auth0

## Décision d'architecture

Le fournisseur retenu pour l'intégration initiale est Auth0, sous réserve de validation des conditions du compte et de la configuration réelle.

Méthodes prévues :
- E-mail + mot de passe (connexion Database Auth0).
- Google.
- Microsoft (connexion Azure AD / Microsoft).
- Apple (si le programme Apple Developer requis est disponible).

Le Worker Cloudflare ne reçoit jamais les mots de passe. Auth0 gère les identifiants, les sessions de connexion, la vérification d'adresse et la récupération du mot de passe. Le Worker vérifie uniquement les jetons d'accès JWT destinés à l'API ZYVERIQ.

## Offre et limites à connaître

La page tarifaire Auth0 annonce actuellement une offre gratuite jusqu'à 25 000 utilisateurs actifs externes et inclut les connexions sociales ainsi que la connexion Database. Les limites et conditions doivent être revérifiées avant ouverture publique :
https://auth0.com/pricing

Le fournisseur d'e-mail intégré à Auth0 est destiné aux essais, pas à la production : Auth0 indique une limite de 10 e-mails par minute et ne garantit pas la fiabilité de livraison. Avant d'ouvrir l'inscription au public, configurer et tester un fournisseur SMTP externe. Aucun e-mail ne doit être présenté comme envoyé si le fournisseur n'est pas configuré.

## Configuration du tenant Auth0

1. Créer un tenant Auth0 et une application de type Single Page Application.
2. Ajouter une API dans Auth0 et définir un identifiant d'API stable (audience), par exemple une URL contrôlée par le projet. Ne pas utiliser l'audience Management API d'Auth0.
3. Activer la connexion Database pour e-mail/mot de passe.
4. Activer Google et Microsoft dans Authentication > Social Connections, puis autoriser l'application.
5. Activer Apple seulement après avoir obtenu les identifiants requis auprès d'Apple.
6. Configurer les URL de callback, logout et web origins à partir des URL exactes du site publié. Ne pas ajouter de domaines inconnus ou génériques.
7. Activer la vérification d'adresse e-mail pour la connexion Database et tester le parcours de récupération du mot de passe.
8. Configurer un fournisseur SMTP externe et tester réception, liens expirés, adresses invalides et limitation d'envoi.

## Variables Cloudflare Worker

Configurer ces variables dans les paramètres du Worker (valeurs non secrètes) :

- `AUTH_ISSUER` : `https://<domaine-du-tenant-auth0>/` (conserver la barre oblique finale).
- `AUTH_AUDIENCE` : identifiant exact de l'API Auth0.
- `AUTH_JWKS_URL` : `https://<domaine-du-tenant-auth0>/.well-known/jwks.json`.

Le client doit demander un jeton d'accès pour l'audience de l'API ZYVERIQ. Sans paramètre `audience`, Auth0 peut retourner un jeton opaque qui ne convient pas à la vérification JWT du Worker.

Aucune clé secrète Auth0 ne doit être placée dans le dépôt, dans le JavaScript du navigateur, dans un ticket GitHub ou dans une capture d'écran. Les secrets éventuels doivent rester dans le gestionnaire de secrets approprié.

## Règles de sécurité

- Ne jamais stocker ni journaliser de mot de passe.
- Ne jamais faire confiance à un `user_id` envoyé par le navigateur.
- Ne jamais lier automatiquement deux comptes uniquement parce qu'ils affichent la même adresse e-mail. La liaison doit exiger une preuve d'authentification des deux identités.
- Refuser les comptes e-mail non vérifiés pour les fonctions communautaires protégées.
- Les comptes Google, Microsoft et Apple sont vérifiés par leur fournisseur d'identité ; la politique de vérification doit néanmoins être testée.
- Les jetons doivent être vérifiés côté Worker : signature RS256, émetteur, audience et expiration.
- Ne pas activer les routes de création de profil, clubs ou modération tant que l'identité vérifiée n'est pas reliée à un profil local et que les contrôles d'autorisation ne sont pas testés.

## Limite Apple et budget zéro

Apple indique que l'Apple Developer Program coûte 99 USD par an et que l'inscription individuelle requiert d'avoir atteint l'âge légal de la majorité. Le bouton Apple peut donc rester indisponible tant qu'un représentant légal ne peut pas gérer cette inscription et que le budget n'est pas approuvé. Ne pas acheter d'abonnement ni demander de paiement pour ce projet.

Référence officielle : https://developer.apple.com/help/account/membership/program-enrollment

## État de livraison

Ce document prépare la configuration ; il ne signifie pas que le tenant Auth0 existe, que les fournisseurs sont activés, que les e-mails sont livrés, ni que l'inscription publique fonctionne. Le déploiement et toute modification des secrets de production restent soumis à une approbation explicite.


## Interface du site (préparation)

La page `site/compte.html` charge le SDK officiel Auth0 SPA depuis le CDN Auth0, puis `site/auth-config.js` et `site/auth.js`.

Le fichier `site/auth-config.js` ne contient que des paramètres publics :
- `domain` : domaine du tenant Auth0, sans protocole.
- `clientId` : identifiant de l'application SPA.
- `audience` : identifiant de l'API ZYVERIQ.
- `apiBaseUrl` : URL publique du Worker.

Ne jamais y placer de secret. Tant que les trois champs Auth0 ne sont pas remplis, les boutons restent désactivés. Le parcours utilise Authorization Code + PKCE via le SDK Auth0 ; le mot de passe n'est jamais saisi sur le site ZYVERIQ.

Dans Auth0, les valeurs « Allowed Callback URLs », « Allowed Logout URLs » et « Allowed Web Origins » doivent être les URL exactes du site publié, avec le chemin `/compte.html` pour callback/logout si cette page est utilisée. Ajouter les URL de prévisualisation uniquement si elles sont réellement nécessaires et contrôlées par le projet.

Le bouton « Créer un compte » utilise `screen_hint=signup`. Les quatre méthodes sont proposées par Universal Login seulement si elles sont activées dans le tenant. Les noms/identifiants de connexions sociales ne sont donc pas codés en dur dans le navigateur.

Après redirection, le site demande un Access Token pour l'audience API et appelle `GET /v1/me`. Tant que les variables Auth0 du Worker ne sont pas configurées, la vérification API échoue volontairement et aucun espace communautaire ne doit être ouvert.

La session SDK utilise le cache mémoire du navigateur : elle n'est pas persistée dans localStorage. La compatibilité de session doit être testée sur les navigateurs mobiles ciblés avant lancement.
