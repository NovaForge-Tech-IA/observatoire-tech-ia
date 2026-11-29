# Mémoire des erreurs et veille publique Zyveriq

## Fonctionnalités présentes dans cette branche

### Mémoire des erreurs
- `memoire_erreurs.py` conserve un registre JSONL dédupliqué dans `data/memoire_erreurs.jsonl`.
- `auto_amelioration.py` enregistre les contrôles en échec ou en délai dépassé.
- Le registre contient seulement le nom du contrôle, le statut, le code de retour, un identifiant technique haché, les dates, le nombre d'occurrences et l'état.
- Les sorties stdout/stderr ne sont jamais copiées dans le registre. Les secrets, adresses, noms de compte et chemins locaux ne sont pas collectés.
- Le workflow planifié sauvegarde le registre dans le dépôt après une exécution, même si les contrôles échouent.
- Les entrées ne sont pas automatiquement déclarées résolues : une correction doit être validée par les tests avant clôture manuelle.

### Veille publique
- `veille_tendances.py` interroge les API publiques de recherche de posts Bluesky et les timelines publiques par hashtag de Mastodon, en lecture seule.
- Il agrège des volumes d'échantillons par grands sujets (IA, gaming, création de jeux, technologie).
- Il ne conserve ni texte des posts, ni pseudonymes, ni identifiants, ni URL de profil.
- Il complète les tendances avec des liens de flux RSS d'éditeurs, de chercheurs et de médias déjà configurés dans `sources_specialisees.py`.
- Le workflow `.github/workflows/veille-reseaux.yml` s'exécute toutes les six heures et conserve un rapport agrégé comme artefact GitHub pendant 14 jours.
- La veille ne publie pas automatiquement d'article. Elle fournit des pistes à vérifier par l'équipe éditoriale.

## Limites importantes
- Les APIs publiques peuvent être indisponibles, limitées ou modifier leurs règles ; les erreurs sont listées dans le rapport.
- Le volume récupéré est un échantillon borné (20 posts maximum par requête), pas une mesure représentative de toute une plateforme.
- Le nombre de posts ne mesure ni la vérité, ni l'opinion générale, ni la popularité réelle d'un sujet.
- Les sources RSS sont des pistes documentaires ; chaque affirmation doit être vérifiée auprès d'une source primaire avant publication.
- Le workflow programmé est ponctuel : ce n'est pas une surveillance instantanée ni un agent permanent.
- La persistance de la mémoire dans GitHub rend le registre visible puisque le dépôt est public. Il ne faut donc y inscrire que des métadonnées techniques minimisées.

## Vérification
Lancer localement :
```bash
python -m unittest discover -s tests -v
python auto_amelioration.py
python veille_tendances.py
```

Le rapport de veille est écrit dans `veille_tendances.json`. Le fichier est un artefact de sortie et ne doit pas être ajouté à une publication publique du site sans revue éditoriale.
