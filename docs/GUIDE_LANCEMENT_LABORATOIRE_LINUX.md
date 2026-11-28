# Guide de lancement du laboratoire sur Linux

Ce guide explique comment démarrer le tableau de bord privé du laboratoire sur un ordinateur Linux.

## Avant de commencer

- Python 3
- Git
- Une connexion Internet pour cloner le dépôt et installer les dépendances

Le tableau de bord privé fonctionne sur l'ordinateur qui exécute Python. Il n'est pas hébergé par GitHub Pages et ne doit pas être exposé sur Internet.

## Installation et démarrage

1. Installe Python 3 et Git avec le gestionnaire de paquets de ta distribution Linux.
2. Ouvre un terminal et clone le dépôt :

   ```bash
   git clone https://github.com/ahmedgeu1277-tech/observatoire-tech-ia.git
   cd observatoire-tech-ia
   ```

3. Crée un environnement Python isolé :

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

4. Installe les dépendances :

   ```bash
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

5. Démarre le tableau de bord :

   ```bash
   python laboratoire_dashboard.py
   ```

6. Ouvre uniquement sur cet ordinateur l'adresse affichée, normalement :

   `http://127.0.0.1:8765/`

7. Pour arrêter le serveur, reviens au terminal et appuie sur `Ctrl+C`.

## Sécurité et confidentialité

- Le serveur doit écouter exclusivement sur `127.0.0.1`.
- Ne remplace pas cette adresse par `0.0.0.0` et ne configure pas de transfert de port sur le routeur.
- Les données de missions, la feuille de route et les prototypes sont conservés localement dans `.laboratoire_prive/`, dossier ignoré par Git.
- Ne place aucune clé API, donnée personnelle ou recherche confidentielle dans un fichier public.
- Les clés des fournisseurs IA doivent être configurées uniquement dans l'environnement local ou dans un gestionnaire de secrets adapté. Ne les colle jamais dans le code ou dans une conversation.

## Limites

Ce tableau de bord n'est pas un service cloud : il fonctionne uniquement lorsque l'ordinateur est allumé et que le processus Python tourne. Les missions IA nécessitent aussi une clé fournisseur configurée localement.

Si une commande échoue, conserve le message d'erreur exact et vérifie d'abord que Python 3 et Git sont correctement installés.
