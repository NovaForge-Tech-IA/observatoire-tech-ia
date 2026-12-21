# Zyveriq — Guide technique, utilisation et reproductibilité

> Document de référence pour comprendre le fonctionnement du dépôt. Il décrit le code observé et ses limites ; il ne constitue ni une promesse de disponibilité ni une certification de sécurité.

## 1. Présentation

Zyveriq est un observatoire éditorial consacré à la technologie, à l'intelligence artificielle, au gaming et à des sujets connexes. Le dépôt contient le site public, les scripts Python de collecte et de génération, les profils d'agents, les workflows GitHub Actions, des archives éditoriales et des tests.

Le projet combine des traitements automatisés et des vérifications humaines. Une sortie générée par IA doit être considérée comme une proposition à contrôler, pas comme une vérité garantie.

## 2. Vue d'ensemble du fonctionnement

Le parcours général d'une publication est le suivant :

1. **Déclenchement** — un workflow GitHub Actions est lancé manuellement ou selon sa programmation.
2. **Préparation** — l'environnement Python est installé et les contrôles techniques prévus par le workflow sont exécutés.
3. **Collecte** — les scripts interrogent les sources publiques configurées. La disponibilité, le format et le contenu de ces sources peuvent changer.
4. **Traitement éditorial** — les informations sont structurées et peuvent être transmises à un fournisseur IA pour proposer une synthèse ou un texte.
5. **Contrôle** — les vérifications disponibles contrôlent notamment certains formats, la présence de secrets potentiels et la cohérence technique. Elles ne remplacent pas une validation éditoriale, juridique ou humaine.
6. **Production des médias** — selon le workflow et les outils disponibles, le projet peut produire des narrations audio, des éléments documentaires ou des traductions.
7. **Publication** — le workflow de publication enregistre les fichiers prévus dans le dépôt ; le site statique est ensuite servi par l'hébergement configuré.

Les workflows sont des tâches ponctuelles. Ils ne constituent pas un serveur exécutant Zyveriq en permanence.

## 3. Architecture des principaux composants

| Composant | Rôle observé |
|---|---|
| `main.py` | Orchestration principale de la veille et de la publication. |
| `sources_specialisees.py` | Collecte de flux et de sources spécialisées, avec isolation de certaines erreurs de source. |
| `ai_providers.py` | Interface commune vers les fournisseurs IA configurés. |
| `agent_architecte.py` | Propose et enregistre des profils d'agents au format JSON ; il ne crée pas de code exécutable. |
| `agent_gardien.py` | Détecte certaines formes de secrets et d'adresses e-mail dans les contenus contrôlés. Ce contrôle est partiel. |
| `agents_dynamiques/` | Profils descriptifs d'agents spécialisés. Leur présence ne signifie pas qu'ils fonctionnent en continu. |
| `site/` | Pages et données destinées au site public. |
| `archives/` | Archives éditoriales conservées dans le dépôt. |
| `tests/` | Tests automatisés du projet. |
| `.github/workflows/` | Automatisations de contrôle, de génération, de maintenance et de publication. |
| `docs/` | Documentation technique, sécurité, état et procédures. |

Pour les détails de sécurité et de continuité, consulter [Architecture modulaire, sécurité et continuité](ARCHITECTURE_SECURITE.md).

## 4. Fournisseurs d'intelligence artificielle

Le module `ai_providers.py` lit les identifiants depuis les variables d'environnement du processus. Les noms de variables actuellement pris en charge incluent :

- `GROQ_API_KEY`
- `HF_API_KEY` ou `HF_TOKEN`
- `FREELLMAPI_API_KEY` pour l'adaptateur correspondant

L'ordre de tentative est défini par `AI_PROVIDER_ORDER`. À défaut, le code utilise `groq,huggingface`. Les modèles peuvent être configurés via `GROQ_MODEL` et `HF_MODEL`.

Le mécanisme essaie les fournisseurs dans l'ordre et peut passer au suivant en cas d'échec. Cela ne garantit ni que les comptes disposent d'un quota, ni que les modèles produisent des réponses équivalentes, ni que le service reste gratuit. Les versions des modèles et les API peuvent évoluer.

**Ne publiez jamais de clé API.** Ne la placez ni dans un fichier du dépôt, ni dans une page web, ni dans une capture d'écran, ni dans un journal de test.

## 5. Comment consulter le site

Le site public est accessible ici :

- [Site Zyveriq](https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html)
- [Centre de pilotage public](https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/espace.html)

Les contenus éditoriaux peuvent provenir de sources publiques et être assistés par IA. Il faut ouvrir les sources originales pour vérifier une information importante. Les pages, fonctions et médias effectivement disponibles peuvent varier selon le dernier déploiement.

## 6. Reproduire un contrôle technique autorisé

Cette procédure est destinée uniquement à l'étude et à la vérification des comportements documentés, dans le cadre de l'autorisation décrite dans [Conditions d'accès et de test](../CONDITIONS-ACCES-ET-TESTS.md). Elle n'autorise pas l'exploitation du service, la réutilisation du programme dans un autre produit, ni sa mise en production.

### Environnement de référence

- Système : environnement Linux ou runner Ubuntu de GitHub Actions.
- Python : version 3.11 pour les workflows principaux.
- Dépendances : liste déclarée dans `requirements.txt`.
- Référence du code : noter le commit exact testé, et non simplement le nom de la branche.

### Préparer un environnement isolé

1. Installer Python 3.11 et Git.
2. Obtenir le code uniquement pour le test autorisé et noter le commit exact.
3. Créer un environnement virtuel :
   `python3 -m venv .venv`
4. L'activer :
   `source .venv/bin/activate`
5. Installer les dépendances déclarées :
   `python -m pip install --upgrade pip`
   `python -m pip install -r requirements.txt`

### Lancer les contrôles sans publier

Depuis la racine du dépôt :

```bash
python -m compileall -q .
python -m unittest discover -s tests -v
python healthcheck.py
```

Ces commandes contrôlent respectivement la compilation des fichiers Python, les tests unitaires découverts et le contrôle de santé du projet. Un résultat positif ne prouve pas l'absence de vulnérabilité et ne valide pas à lui seul la qualité éditoriale.

Ne lancez pas les workflows de publication, de génération ou de maintenance avec des secrets réels pour une simple reproduction. N'exécutez pas le programme comme service public et ne l'exposez pas sur Internet.

## 7. Méthode de traçabilité d'un résultat

Pour permettre à une autre personne de comprendre comment un résultat a été obtenu, chaque expérience publiée devrait, lorsque ces informations sont disponibles, indiquer :

- l'identifiant du commit testé ;
- la date et l'heure UTC du test ;
- le nom du workflow et son identifiant d'exécution ;
- la commande ou le contrôle exact exécuté ;
- les versions de Python et des dépendances ;
- le fournisseur IA et l'identifiant/version du modèle, sans révéler de secret ;
- les sources publiques consultées et leur date de consultation ;
- les paramètres non sensibles ayant une influence sur le résultat ;
- les sorties observées, les erreurs, les limites et les étapes de vérification humaine.

Ne pas publier de jetons, d'en-têtes d'authentification, de données personnelles, de prompts privés ou de contenu soumis à restriction.

### Reproductibilité des résultats IA

Une sortie générée par un modèle distant peut changer même avec une consigne identique : le fournisseur peut mettre à jour le modèle, les sources évoluent et certains traitements sont non déterministes. Il faut donc distinguer :

- **reproductibilité du protocole** : refaire les mêmes étapes et contrôles ;
- **comparabilité** : comparer les résultats avec les mêmes paramètres et sources ;
- **identité de sortie** : obtenir exactement le même texte ou média, ce qui n'est pas garanti avec un service IA distant.

Une expérience doit mentionner laquelle de ces trois propriétés elle démontre.

## 8. Limites connues et interprétation

- Les workflows GitHub Actions peuvent être retardés, désactivés ou interrompus.
- Les fournisseurs IA peuvent être indisponibles, changer leurs modèles ou appliquer des quotas.
- Les sources externes peuvent modifier leurs pages, flux ou conditions d'accès.
- Les contrôles automatisés ne sont pas un audit complet de sécurité.
- Un profil d'agent enregistré n'est pas nécessairement un agent actif.
- Une fonctionnalité présente dans le code peut ne pas être déployée ou accessible sur le site.
- Les traductions et médias générés peuvent être incomplets ou nécessiter une correction.
- Le site public et les fichiers du dépôt ne doivent contenir aucune donnée confidentielle.

## 9. Structure de la documentation

- [Conditions d'accès et de test](../CONDITIONS-ACCES-ET-TESTS.md) — limites de l'autorisation d'étude et de test.
- [Architecture et sécurité](ARCHITECTURE_SECURITE.md) — séparation des modules, secrets et limites.
- [État d'avancement](ETAT_AVANCEMENT_GLOBAL.md) — état déclaré et chantiers restants.
- [Politique de sécurité](../SECURITY.md) — signalement responsable et règles de protection.

---

Dernière révision documentaire : 21 décembre 2026. Vérifier les fichiers et les workflows du commit courant avant de considérer cette description comme à jour.

## 10. Guide très simple : comprendre un article en 2 minutes

Aucune installation n'est nécessaire pour lire et vérifier un article.

1. Ouvrir le [site Zyveriq](https://novaforge-tech-ia.github.io/observatoire-tech-ia/site/index.html).
2. Choisir un article et lire son titre, son résumé, son verdict et le conseil.
3. Repérer la mention « rédigé avec l'aide de… » : elle indique le fournisseur IA utilisé pour la rédaction de cet article, lorsqu'il est enregistré dans la fiche.
4. Ouvrir les liens de la rubrique « Sources ». Lire les pages originales, comparer les dates et vérifier que la source dit réellement ce que l'article lui attribue.
5. Distinguer une source officielle (éditeur ou fabricant), un média et une source de recherche. Un article de presse n'est pas une annonce officielle.
6. Si une information est incertaine ou absente des sources, ne pas la considérer comme confirmée.

**À retenir :** l'IA aide à rédiger et à traduire ; les liens des sources servent à vérifier les faits. L'IA n'est pas elle-même une preuve.

## 11. Qu'est-ce qui est créé par l'IA ?

| Élément | Méthode réellement utilisée dans le code examiné |
|---|---|
| Sélection de thèmes hebdomadaires | Un modèle IA propose un thème à partir de titres récupérés dans un flux Google Actualités RSS. |
| Texte des articles | Un modèle IA rédige le titre, le résumé, le verdict et le conseil à partir des sources collectées. Le code contrôle ensuite les champs et les sources sélectionnées. |
| Analyses d'agents spécialisés | Un modèle IA peut produire de courtes pistes d'analyse à partir des sources. Le code précise qu'elles ne sont pas des preuves indépendantes. |
| Traductions d'articles | Un modèle IA traduit les champs éditoriaux en anglais, espagnol, allemand, portugais, arabe et chinois simplifié lorsque la génération et les contrôles réussissent. |
| Narration audio | Synthèse vocale Microsoft Edge TTS avec des voix Neural. Ce n'est pas la voix du modèle qui a rédigé l'article. |
| Documentaire hebdomadaire | Assemblage automatique d'articles déjà publiés et de chapitres méthodologiques ; le script indique qu'il compile les contenus et n'ajoute pas de nouveaux faits. |
| Documentaire multilingue de test | Traduction assistée par IA, synthèse vocale et génération vidéo à partir des articles existants, selon la réussite des étapes. |
| Contrôles de sécurité et de cohérence | Principalement des règles programmées et des tests Python, pas une IA qui certifie le contenu. |

### Quel fournisseur et quel modèle IA ?

Le module `ai_providers.py` peut utiliser les fournisseurs suivants :

- **Groq** : modèle par défaut configuré dans le code, `openai/gpt-oss-20b`.
- **Hugging Face Inference** : modèle par défaut du module, `Qwen/Qwen2.5-72B-Instruct`.
- **FreeLLMAPI** : option facultative si elle est configurée par l'administrateur.

L'ordre par défaut est `groq,huggingface`. Si le premier fournisseur échoue et que le second est configuré, le module peut basculer vers lui. Les workflows peuvent remplacer les modèles par défaut au moyen des variables GitHub ; par exemple, le workflow hebdomadaire configure actuellement par défaut `Qwen/Qwen2.5-7B-Instruct` pour Hugging Face. Le modèle réellement appelé dépend donc des variables configurées au moment de l'exécution.

**Limite de traçabilité constatée :** le code des articles enregistre actuellement le nom du fournisseur dans la mention IA (par exemple Groq ou Hugging Face), mais ne conserve pas systématiquement l'identifiant exact du modèle utilisé pour chaque article. Il serait donc incorrect d'affirmer, pour un ancien article, que GPT-OSS-20B ou Qwen 72B l'a précisément rédigé sans journal d'exécution correspondant. Pour une traçabilité complète, chaque nouvelle fiche devrait enregistrer le fournisseur, l'identifiant exact du modèle, la date d'exécution et le commit du code.

Les noms de modèles sont des valeurs de configuration, pas une garantie que le fournisseur les rend disponibles à chaque instant. Vérifier les paramètres et journaux de l'exécution correspondante avant de publier une attribution précise.

## 12. Reproduire un résultat : trois niveaux

### Niveau A — Vérification par tout le monde, sans installer quoi que ce soit

- Ouvrir l'article sur le site.
- Ouvrir chacune de ses sources.
- Comparer les affirmations importantes avec les pages originales.
- Noter les différences, les informations manquantes et la date de consultation.
- Partager un compte rendu avec le lien de l'article et les références, sans recopier le programme.

C'est la méthode recommandée au grand public.

### Niveau B — Refaire les tests automatiques sur un ordinateur

Suivre la procédure « Reproduire un contrôle technique autorisé » plus haut : Python 3.11, environnement virtuel, dépendances, puis compilation, tests unitaires et healthcheck. Noter le commit exact et les versions utilisées. Ne pas lancer le workflow de publication.

### Niveau C — Reproduire une génération IA

Cette étape est réservée à une personne autorisée disposant de son propre accès fournisseur. Elle nécessite des identifiants privés configurés localement, jamais partagés publiquement. Les quotas, modèles disponibles, versions d'API et contenus des sources peuvent changer : le texte généré peut donc différer. Le protocole peut être reproduit, mais le texte exact n'est pas garanti.

Ne jamais demander à un visiteur de fournir sa clé API à Zyveriq, de la publier dans une issue ou de la transmettre à un autre participant.
