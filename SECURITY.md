# Sécurité de Zyveriq

## Signalement responsable
Ne publiez jamais de vulnérabilité, de secret, de jeton ou de donnée personnelle dans une issue publique. Utilisez l'onglet Security du dépôt et le signalement privé lorsqu'il est disponible.

## Règles de protection
- Aucun secret, jeton, mot de passe, document privé ou archive de recherche ne doit être ajouté au dépôt public.
- Les clés API restent dans les secrets GitHub ou dans un gestionnaire local, jamais dans le code ni dans les journaux.
- Le site public ne reçoit que des données explicitement validées pour publication.
- Les agents et traitements confidentiels ne doivent pas être exécutés dans le navigateur.
- Toute nouvelle dépendance doit être justifiée, maintenue, compatible avec Python 3.11 et contrôlée avant intégration.
- Les alertes de dépendances et les échecs CI doivent être examinés avant publication.
- Les actions GitHub reçoivent uniquement les permissions nécessaires à leur tâche.
- Les sauvegardes privées restent dans l'espace privé Box NEXORA/Zyveriq, jamais dans le dossier public du site.

## Limites
Le dépôt public et les pages publiques peuvent être consultés et copiés. Ce fichier décrit des règles de sécurité ; il ne rend pas privé un dépôt public et ne garantit pas l'absence de vulnérabilités.
