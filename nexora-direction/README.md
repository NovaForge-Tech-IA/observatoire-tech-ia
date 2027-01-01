# NEXORA Direction — prototype local

Ce dossier contient un prototype autonome de tableau de direction pour préparer l'organisation NEXORA.

## Fonctions
- Visualiser la direction, les 10 ministères et les 30 sièges du conseil.
- Séparer le budget réel d'une enveloppe de planification fictive.
- Enregistrer localement missions, réunions et profils de démonstration.
- Garder le PDG décisionnaire final pour les nominations et la succession.

## Sécurité — limites impératives
- Le dépôt parent est public : ne jamais y saisir d'informations privées, d'adresses e-mail, de mots de passe, de contrats ou de données personnelles.
- Cette maquette n'a ni authentification, ni serveur, ni contrôle d'accès. Les données restent dans le navigateur (localStorage) et ne sont pas synchronisées.
- Elle n'est pas adaptée à une vraie équipe et ne doit pas être publiée comme portail privé.
- Avant un vrai déploiement : activer Cloudflare Access, créer une application privée, définir une liste d'e-mails autorisés, ajouter un backend avec droits par rôle, sauvegardes et journal d'audit.
- Aucun paiement, recrutement rémunéré ou engagement contractuel n'est intégré.

## Lancer
Ouvrir prototype/index.html dans un navigateur. Les données restent sur cet appareil. Le bouton de réinitialisation efface uniquement les données locales de cette maquette.

## Budget
Le budget réel initial est fixé à 0 €. Les enveloppes internes sont fictives et séparées des fonds disponibles. Aucun dépassement ni paiement n'est autorisé par le prototype.
