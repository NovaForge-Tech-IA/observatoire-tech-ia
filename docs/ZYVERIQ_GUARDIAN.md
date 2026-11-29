# Zyveriq Guardian — règles de modération et de bannissement

## État réel
Ce document et le module `zyveriq_guardian.py` définissent des règles testables. Ils ne constituent pas encore un service de comptes ni un système actif sur le site public. GitHub Pages est un hébergement statique : l'application réelle exige un backend HTTPS, une base de données, une authentification et une console de modération.

## Périmètre de modération
Les mêmes règles s'appliquent aux pseudonymes, biographies, commentaires, chats, messages de clubs, noms de clubs, descriptions de défis, publications et annonces de logiciels.

Sont interdits : racisme, haine ciblée, menaces crédibles, harcèlement, glorification ou encouragement de crimes de guerre, appels à la violence, propagande extrémiste et usurpation destinée à nuire. Le contexte compte : citer un propos pour le dénoncer ou le signaler ne doit pas être traité comme une approbation automatique.

## Échelle de sanctions
- Pseudo non conforme : refus du pseudo et demande de modification.
- Première infraction mineure : avertissement ou suspension courte.
- Récidive / harcèlement : 1, 7 ou 30 jours selon gravité.
- Infraction grave : 90, 180 ou 365 jours.
- Cas exceptionnellement grave ou récidive persistante : 730 jours (2 ans) ou 1095 jours (3 ans).
- Bannissement permanent : réservé aux cas graves ou répétés, après examen humain et justification documentée.

La durée doit être motivée par les faits, la gravité, les récidives et le risque pour les membres. Les sanctions sont notifiées et peuvent faire l'objet d'un appel. Un filtre automatique peut masquer temporairement un contenu et le transmettre à un modérateur, mais ne doit pas prononcer seul un bannissement permanent.

## Comptes et appareils
- Vérification d'adresse email avant les fonctions communautaires.
- Un compte par personne selon les règles de la plateforme, avec contrôles anti-abus proportionnés.
- Utiliser un identifiant d'installation aléatoire créé par l'application, puis une empreinte HMAC calculée côté serveur.
- Ne pas collecter IMEI, adresse MAC, numéro de série du processeur, numéros de composants ou empreinte matérielle exhaustive.
- L'adresse IP peut uniquement être un signal de risque limité dans le temps, jamais une preuve suffisante : foyer partagé, école, réseau mobile et VPN peuvent être communs.
- Un blocage d'appareil doit être limité à l'identifiant d'installation concerné. Prévoir une révision manuelle en cas d'appareil partagé, réinitialisé ou remplacé.
- Ne jamais bannir automatiquement tous les utilisateurs d'une même adresse IP.

## Données, sécurité et conservation
Les emails, adresses IP, pseudonymes et identifiants en ligne sont des données personnelles. Stocker le minimum nécessaire, avec accès réservé aux modérateurs habilités, journalisation des consultations et durée de conservation définie. Les empreintes HMAC nécessitent un secret serveur conservé hors du dépôt GitHub. Ne jamais mettre de secret dans le JavaScript public.

Avant lancement, publier une politique de confidentialité claire et définir les durées exactes avec un responsable légal. Prévoir l'exercice des droits et la suppression ou l'anonymisation lorsque les données ne sont plus nécessaires.

## Architecture nécessaire avant activation
1. Backend HTTPS et base de données privée.
2. Comptes avec email vérifié, sessions sécurisées et limitation de tentatives.
3. Tables séparées pour utilisateurs, installations, contenus signalés, sanctions, appels et journal d'audit.
4. Middleware serveur vérifiant les sanctions à chaque action communautaire.
5. File de modération, interface réservée aux modérateurs et double validation pour les sanctions permanentes.
6. Procédure d'appel et mécanisme de levée d'un blocage erroné.
7. Tests de sécurité, de confidentialité, de partage d'appareil et de contournement avant ouverture au public.

**Important :** ce dépôt ne doit pas prétendre qu'un bannissement est appliqué tant que le backend et les contrôles côté serveur ne sont pas déployés et testés.
