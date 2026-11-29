# Étude d'intégration — OpenClaude, OpenMAIC, Academic Research Skills, MiniMind et Melvynx

Date de l'étude : 2026-11-29

## Objectif

Évaluer ces ressources pour améliorer Zyveriq sans introduire de dépense obligatoire, de dépendance fragile, de collecte abusive ou de risque de licence. Cette étude ne signifie pas que les projets externes sont installés, exécutés ou intégrés en production.

## Décisions synthétiques

| Ressource | Apport | Décision Zyveriq | Blocage / précaution |
|---|---|---|---|
| OpenClaude (marionantes/open-claude) | Agents spécialisés, mémoire à deux niveaux, routines, rapports et observabilité | S'inspirer de l'architecture et prototyper des rôles/compétences neutres côté dépôt ; ne pas adopter toute la plateforme | Nécessite Claude Code, Python 3.11+, Node 18+ et des identifiants/fournisseurs. Le projet est indépendant d'Anthropic. Ne pas supposer que l'usage de Claude est gratuit. |
| OpenMAIC (aiif/openmaic) | Expériences d'apprentissage multi-agents, projets guidés, simulations interactives, export HTML/PPTX | Candidat pour un futur laboratoire éducatif isolé ou des démonstrations exportables ; commencer par un prototype léger et séparé | Application web complète avec dépendances et fournisseur LLM à configurer ; vérifier la licence exacte de la version/tag retenu et les coûts des modèles avant toute intégration. Ne pas l'ajouter au site statique directement. |
| Academic Research Skills (Imbad0202/academic-research-skills) | Recherche bibliographique, synthèse, rédaction, revue, révision, traçabilité | Adopter uniquement les principes généraux : questions explicites, sources primaires, citations, journal de preuve, vérification contradictoire et signalement des lacunes | Le dépôt indique une licence CC BY-NC 4.0 : pas de copie, redistribution ou incorporation du contenu sous cette licence dans un produit commercial sans autorisation adaptée. Vérifier la licence avant chaque réutilisation. |
| MiniMind (jingyaogong/minimind) | Apprendre l'architecture d'un petit LLM et son pipeline d'entraînement | Garder comme piste éducative/recherche, sans en faire le moteur de Zyveriq aujourd'hui | Le temps d'entraînement annoncé est lié à du matériel GPU dédié (exemple NVIDIA 3090). Le PC de développement connu (i5-3470, 8 Go RAM, Intel HD) n'est pas adapté à un entraînement réaliste. Ne pas promettre un modèle compétitif ou gratuit à entraîner localement. Licence annoncée Apache-2.0 ; vérifier le dataset et les poids séparément. |
| Chaîne Melvynx (@melvynxdev) | Veille francophone sur Claude Code, agents, mémoire, outils et pratiques de développement | Ajouter à la liste de veille éditoriale ; extraire des idées depuis les vidéos publiques, puis vérifier les affirmations avec documentation primaire et tests | Une vidéo est une source secondaire, parfois sponsorisée. Ne pas recopier ses contenus, scripts ou formations. Distinguer opinion, démonstration, partenariat et fait vérifié. |

## Architecture cible proposée

### 1. Noyau indépendant des fournisseurs

- Conserver les instructions d'agents, les compétences, les décisions et la mémoire sous forme de fichiers Markdown/JSON versionnés.
- Définir des interfaces neutres pour les modèles : fournisseur, modèle, capacité, coût estimé, limite de contexte et statut de disponibilité.
- Aucun fournisseur ne doit être obligatoire pour lire le site, consulter les archives ou exécuter les tests locaux.
- Un modèle absent ou en panne doit produire un état explicite et un retour de secours, jamais simuler une réponse.

### 2. Équipe d'agents contrôlée

Rôles proposés : coordinateur, développeur, testeur, chercheur documentaire, veilleur, réviseur sécurité/confidentialité et rédacteur.

- Chaque agent reçoit une mission limitée, des fichiers autorisés et des critères de réussite.
- Les agents peuvent proposer des changements ; les tests et une validation humaine restent requis avant fusion ou publication.
- Pas d'accès global aux comptes, emails, paiements ou réseaux sociaux par défaut.
- Pas d'auto-modification des règles de sécurité, des permissions ou des secrets.

### 3. Mémoire durable et apprentissage des erreurs

- Garder un journal d'incidents minimisé : identifiant, date, catégorie, étape, cause confirmée ou hypothèse, correction, test de non-régression et statut.
- Ne pas enregistrer de secrets, données personnelles, messages privés ou sorties brutes contenant potentiellement des informations sensibles.
- Dédupliquer les incidents et distinguer une erreur reproduite d'une simple ressemblance.
- La mémoire propose des corrections ; elle ne modifie pas seule la production.

### 4. Recherche scientifique et vérification

Pour chaque affirmation importante :
1. Formuler une question vérifiable.
2. Chercher d'abord les sources primaires (documentation officielle, dépôt, publication ou données originales).
3. Enregistrer titre, auteur/éditeur, date, URL, date de consultation et passage justificatif.
4. Distinguer fait établi, estimation, hypothèse, opinion et publicité.
5. Chercher une preuve contraire ou une limite.
6. Refuser de présenter une information comme confirmée si les preuves manquent.

### 5. Veille Melvynx et réseaux publics

- Surveiller uniquement les publications et métadonnées publiquement accessibles selon les règles de la plateforme.
- Utiliser les flux officiels/API autorisés lorsque disponibles ; pas de contournement de connexion, CAPTCHA, paywall ou limite technique.
- Pour chaque vidéo : titre, URL, date, thèmes, résumé original court, idées à tester et sources primaires de vérification.
- Les résumés doivent être rédigés indépendamment, sans reprendre les scripts, miniatures ou formations.
- Ne pas aspirer les commentaires ou profiler les abonnés. Aucun message privé, pseudonyme individuel ou donnée sensible.
- Une vidéo sponsorisée doit être étiquetée comme telle si l'information est disponible.
- La veille prépare des fiches ; elle ne publie pas automatiquement.

### 6. OpenMAIC comme espace d'apprentissage

- Prototype séparé, non chargé dans la page d'accueil.
- Commencer par une expérience autonome exportable, avec scénarios pédagogiques et simulations déterministes.
- Mesurer la mémoire, le temps de chargement et l'usage sur tablette/PC modeste.
- N'activer les agents LLM que lorsqu'un fournisseur et un budget/plafond sont explicitement configurés.
- Vérifier les licences des dépendances et contenus avant d'importer du code.

### 7. MiniMind comme parcours de formation

- Étudier les blocs tokenizer, pré-entraînement, fine-tuning et évaluation pour le parcours « comprendre comment fonctionne un LLM ».
- Ne pas lancer d'entraînement GPU dans GitHub Actions ni sur l'infrastructure de production.
- Ne pas importer de grands datasets/poids dans le dépôt Zyveriq.
- Toute expérimentation doit être opt-in, limitée en durée/stockage et accompagnée d'une mesure de qualité.
- Évaluer d'abord des modèles compacts déjà publiés avant de considérer un entraînement depuis zéro.

## Feuille de route recommandée

1. Stabiliser et vérifier la PR de mémoire des erreurs et de veille publique avant toute nouvelle automatisation.
2. Créer un format commun de fiche de recherche et de source vérifiée.
3. Ajouter Melvynx à la veille éditoriale avec vérification des informations et attribution des liens.
4. Concevoir une petite bibliothèque de compétences neutres et versionnées pour les agents Zyveriq.
5. Faire un prototype éducatif OpenMAIC séparé seulement après audit de licence, dépendances, ressources et coûts.
6. Ajouter un parcours pédagogique MiniMind, sans déployer de modèle local sur le PC actuel.
7. Évaluer toute intégration complète sur un environnement de test, jamais directement sur le site public.

## Sources consultées

- OpenClaude : https://github.com/marionantes/open-claude
- OpenMAIC : https://github.com/aiif/openmaic
- Academic Research Skills : https://github.com/Imbad0202/academic-research-skills
- Licence Academic Research Skills : https://github.com/Imbad0202/academic-research-skills/blob/main/LICENSE
- MiniMind : https://github.com/jingyaogong/minimind
- Chaîne Melvynx : https://www.youtube.com/@melvynxdev
- Vidéo Melvynx « Comment rendre Claude capable de TOUT faire » : https://www.youtube.com/watch?v= (URL vidéo à confirmer depuis la chaîne avant archivage définitif)
- Synthèse publique Melvynx du 27 novembre 2026 : https://postsingularityinstitute.org/fr/syntheses/UC5HDIVwuqoIuKKw-WbQ4CvA_dsYmqMGbDW0/

## Limites de cette étude

Les dépôts et pages publiques ont été examinés ; les applications n'ont pas été installées ni exécutées. Les licences et fonctionnalités peuvent évoluer : vérifier les fichiers LICENSE, les versions et les dépendances du commit/tag retenu avant toute intégration. Aucun secret, compte externe ou service payant n'a été configuré.
