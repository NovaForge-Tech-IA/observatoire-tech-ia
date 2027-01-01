# Coffre de connaissances Zyveriq — Obsidian

Ce dossier est un coffre Obsidian compatible avec Markdown standard. Il contient uniquement de la documentation publique du projet.

## Ouvrir dans Obsidian
1. Récupérer le dépôt GitHub sur un appareil où Obsidian est installé.
2. Dans Obsidian, choisir **Ouvrir un dossier comme coffre-fort** et sélectionner le dossier `obsidian`.
3. Les liens internes `[[...]]` deviennent navigables dans Obsidian.

## Synchronisation
- Obsidian stocke les notes en fichiers Markdown ordinaires.
- Pour synchroniser avec GitHub, utiliser le plugin communautaire **Obsidian Git** ou Git en ligne de commande.
- Ne jamais synchroniser de clé API, mot de passe, donnée personnelle, note privée ou brouillon confidentiel dans ce dépôt public.
- Faire un commit avant chaque synchronisation et vérifier les changements entrants pour éviter les conflits.
- GitHub n'est pas une sauvegarde privée : ce dépôt est public.

## Organisation
- `00 - Accueil.md` : tableau de bord.
- `01 - Architecture Zyveriq.md` : architecture et limites réelles.
- `02 - Registre des décisions.md` : décisions techniques.
- `03 - Sources et veille.md` : règles de veille vérifiable.
- `Templates/` : modèles de notes.

Ce coffre est documentaire. Il ne donne pas automatiquement accès aux notes locales à Zyveriq ou à ses agents. Une intégration logicielle dédiée devra lire uniquement les fichiers explicitement autorisés.
