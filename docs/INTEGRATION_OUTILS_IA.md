# Architecture d'intégration des outils IA de Zyveriq

Date de vérification : 2026-11-29

Ce document définit une intégration progressive et prudente de cinq projets externes. Il ne signifie pas que ces outils sont installés, exécutés ou connectés à Zyveriq.

## Objectif

Construire une chaîne de travail modulaire dans laquelle :
- les agents spécialisés planifient et exécutent des tâches limitées ;
- les recherches sont sourcées et vérifiées ;
- les contenus pédagogiques peuvent devenir des cours interactifs ;
- les expériences de modèles locaux restent séparées de la production ;
- les erreurs et coûts sont suivis ;
- chaque action risquée exige une validation humaine.

## Les cinq composants

### 1. OpenClaude — marionantes/open-claude

Dépôt : https://github.com/marionantes/open-claude  
Licence annoncée : MIT.  
Rôle proposé : orchestration d'agents spécialisés, routines, mémoire de travail, tableau de bord et consolidation.

Usages possibles :
- répartir les tâches entre recherche, rédaction, contrôle qualité et maintenance ;
- tenir un journal de décisions et de tâches ;
- préparer des rapports périodiques ;
- contrôler les routines et leur coût.

Limites :
- projet indépendant et non officiel vis-à-vis d'Anthropic ;
- nécessite Claude Code, Python 3.11+, Node.js 18+ et uv selon son README ;
- les modèles et identifiants externes peuvent coûter de l'argent ;
- ne pas activer les routines d'envoi d'emails, de finance ou d'administration sans besoin réel et consentement.

### 2. OpenClaude — mhe​els/openclaude

Dépôt : https://github.com/mheels/openclaude  
Rôle proposé : CLI d'agent de programmation pouvant utiliser différents fournisseurs et modèles, y compris des solutions locales.

Usages possibles :
- aider à modifier le code dans un environnement de développement contrôlé ;
- exécuter des tests ciblés ;
- comparer des fournisseurs compatibles ;
- utiliser Ollama ou un autre modèle local si le matériel le permet.

Avant toute intégration :
- auditer la licence exacte de la version retenue, ses dépendances et ses avis de sécurité ;
- examiner les outils shell, fichiers, MCP, accès réseau et permissions ;
- désactiver par défaut les commandes destructives et l'accès aux secrets ;
- utiliser un dépôt de travail isolé et une branche dédiée ;
- ne pas donner à l'agent le droit de fusionner ou déployer.

Ce projet est distinct de marionantes/open-claude : les deux ne doivent pas être confondus ni fusionnés.

### 3. OpenMAIC

Dépôt : https://github.com/THU-MAIC/OpenMAIC  
Licence racine annoncée : MIT ; certains composants embarqués gardent leurs propres licences.

Rôle proposé : couche d'apprentissage interactif :
- cours et ateliers guidés par plusieurs agents ;
- quiz et exercices ;
- explications adaptées au niveau ;
- simulations pédagogiques et parcours d'apprentissage.

Ne pas importer le dépôt entier dans le site statique sans audit des dépendances, de l'architecture serveur, des exigences de modèles et des licences de chaque sous-composant. Préférer une expérimentation séparée avant de décider d'une intégration.

### 4. Academic Research Skills

Dépôt : https://github.com/Imbad0202/academic-research-skills  
Licence : Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0).

Rôle méthodologique possible :
- structurer une question de recherche ;
- faire une revue de littérature ;
- vérifier les affirmations et les références ;
- comparer les sources et documenter les incertitudes ;
- séparer les résultats établis, hypothèses et opinions.

Restriction essentielle : la licence NC interdit l'utilisation commerciale du matériel couvert. Zyveriq pouvant avoir un objectif commercial futur, ne pas copier, redistribuer, adapter ou intégrer ses fichiers, prompts ou compétences dans le produit commercial. Pour l'instant, on peut étudier les idées générales et concevoir indépendamment une méthode originale, sans reproduire son contenu protégé. Toute réutilisation future exige une analyse de licence et, si nécessaire, une autorisation du titulaire.

### 5. MiniMind

Dépôt : https://github.com/jingyaogong/minimind  
Licence : Apache-2.0.

Rôle proposé : laboratoire expérimental pour comprendre et entraîner un petit modèle de langage :
- apprendre l'architecture d'un modèle ;
- tester tokenisation, entraînement et évaluation ;
- créer un prototype spécialisé sur des données libres et autorisées ;
- mesurer qualité, latence, mémoire et coût.

Ce n'est pas un modèle prêt à remplacer un assistant avancé. L'entraînement complet peut dépasser les capacités du PC d'entrée de gamme du projet. Commencer par lecture du code, petits tests CPU ou notebook temporaire à quota gratuit, sans promettre un entraînement complet gratuit. Conserver les notices de licence et documenter les données d'entraînement.

## Architecture cible

1. **Coordinateur** : OpenClaude marionantes organise les tâches et les agents.
2. **Agent de code** : OpenClaude mhe​els intervient uniquement dans un espace de développement isolé.
3. **Agent de recherche** : applique une méthode indépendante de recherche, vérification des sources et traçabilité inspirée des bonnes pratiques académiques.
4. **Agent pédagogique** : OpenMAIC est évalué pour produire des cours interactifs et quiz.
5. **Laboratoire modèle** : MiniMind reste séparé et ne reçoit que des données autorisées.
6. **Mémoire d'incidents** : enregistre les erreurs minimisées, causes confirmées, corrections, tests de non-régression et statut.
7. **Veille** : sources publiques et API autorisées ; agrégation des tendances, sans collecte de messages privés ni profilage des personnes.

Les composants communiquent par des formats documentés et des interfaces explicites. Aucun composant ne doit recevoir tous les secrets ou tous les droits.

## Contrôles de sécurité obligatoires

- Exécuter les outils dans un environnement isolé, sans privilèges administrateur.
- Accorder uniquement les fichiers nécessaires ; bloquer par défaut les dossiers de secrets et données privées.
- Ne jamais publier une clé API, un token, un fichier .env ou une donnée personnelle dans Git.
- Limiter le réseau sortant aux services nécessaires ; prévoir quotas, timeouts et limites de taille.
- Exiger validation humaine pour fusion, déploiement, dépenses, création de comptes, envoi de messages et publication publique.
- Les agents ne doivent pas s'auto-accorder des permissions ni modifier leurs propres règles de sécurité.
- Conserver les journaux techniques minimisés ; ne pas archiver les prompts privés ou données personnelles par défaut.
- Prévoir arrêt d'urgence, révocation des accès, retour arrière et tests de restauration.
- Toute veille sociale doit respecter les conditions d'utilisation des plateformes, les droits d'auteur et la vie privée.
- Pour les utilisateurs mineurs, éviter les mécanismes addictifs, la publicité comportementale et les contacts non sollicités.

## Ordre de réalisation

### Étape A — inventaire et compatibilité
- relever versions, licences, dépendances, exigences matérielles, API et fonctions réellement disponibles ;
- établir une matrice des permissions et des coûts ;
- vérifier si une installation locale est possible sans compte payant.

### Étape B — prototypes isolés
- tester chaque projet séparément ;
- utiliser des données synthétiques ;
- mesurer installation, mémoire, CPU, latence, réseau et facilité de désinstallation ;
- ne connecter aucun prototype à la production.

### Étape C — premiers connecteurs internes
- définir un format commun de tâche, résultat, erreur et provenance ;
- commencer par des connecteurs en lecture seule ;
- ajouter des tests de permissions et de refus d'accès ;
- conserver la validation humaine.

### Étape D — pilote privé
- exécuter une tâche de recherche et une tâche de test logiciel ;
- vérifier les citations, les résultats et les journaux ;
- faire un audit de sécurité avant toute automatisation plus large.

### Étape E — décision
Pour chaque outil, choisir explicitement : intégrer, garder comme outil externe, remplacer ou abandonner. Une intégration n'est terminée qu'après tests reproductibles et documentation.

## Critères d'acceptation

- Aucun composant n'est présenté comme actif avant une preuve d'installation et un test.
- Les deux OpenClaude sont clairement distingués.
- Les licences sont conservées et les restrictions non commerciales d'Academic Research Skills sont respectées.
- Aucun secret n'est ajouté au dépôt.
- Aucun agent ne peut fusionner ou déployer seul.
- Les tests et limites matérielles sont documentés.
- Les coûts récurrents sont nuls par défaut ; toute exception est présentée avant activation.

## Sources officielles consultées

- https://github.com/marionantes/open-claude
- https://github.com/mheels/openclaude
- https://github.com/THU-MAIC/OpenMAIC
- https://github.com/Imbad0202/academic-research-skills
- https://github.com/jingyaogong/minimind
