# Simulateur de leurres Zyveriq (local uniquement)

## But
Tester les mécanismes de détection avec des pages factices sans exposer le vrai site.
Les chemins `/admin`, `/.env`, `/backup.zip`, `/debug`, `/api/internal` et
`/phpmyadmin` servent uniquement des réponses fictives.

## Lancement
Depuis la racine du dépôt :

```bash
python scripts/zyveriq_honeypot.py
```

Ouvrir ensuite `http://127.0.0.1:8766/`. Arrêter avec Ctrl+C.

## Garanties et limites
- Écoute uniquement sur `127.0.0.1`, jamais sur `0.0.0.0`.
- N'est pas relié au site public ni au tableau de bord réel.
- N'exécute aucun code reçu et ne lit/enregistre aucun corps POST.
- Ne collecte ni IP, ni cookie, ni identifiant, ni mot de passe, ni chaîne de requête.
- Journal mémoire limité à 200 événements, affiché à l'arrêt puis perdu.
- Limitation de débit locale : 20 requêtes/minute.
- Les leurres ne bloquent pas un attaquant et ne remplacent ni pare-feu, ni mises à jour,
  ni authentification, ni sauvegardes.

**Important :** GitHub Pages est un hébergement statique. Ce simulateur n'est pas actif
sur le site public. Un vrai honeypot Internet nécessiterait un serveur isolé, une
surveillance et une validation de sécurité avant tout déploiement.
