# Mission complète de l'agent IA — Zyveriq

Ce document est le cahier des charges de travail pour Codex, GitHub Copilot ou un autre agent de développement connecté au dépôt. Il décrit la cible, les priorités, les dépendances et les preuves attendues. Il ne signifie pas que les fonctions listées sont déjà construites.

## Mission générale

Faire évoluer Zyveriq d'un site éditorial/PWA et d'un ensemble d'outils locaux vers une plateforme internationale fiable pour découvrir, apprendre, créer et partager des projets autour de la technologie, de l'intelligence artificielle et du gaming.

L'agent doit avancer par petits lots, ouvrir des PR vérifiables et ne jamais sacrifier la sécurité pour respecter une date. Il ne doit pas lancer une inscription publique tant que les protections essentielles ne sont pas prêtes.

## État de départ connu

Consulter le README et `docs/ETAT_AVANCEMENT_GLOBAL.md` pour l'état exact. Les points suivants sont explicitement connus :
- Site statique GitHub Pages et PWA existants.
- Interface d'accueil traduite en français, anglais, espagnol, allemand, portugais, arabe et chinois.
- Articles et documentaires ; la traduction de tous les contenus n'est pas garantie.
- Défis et rang enregistrés localement, pas de classement mondial.
- Éditeur visuel local et ateliers de génération de squelettes ; pas de publication collaborative distante ni d'IDE complet.
- Worker Cloudflare et D1 créés ; Worker versionné actuellement limité à un endpoint de santé en lecture seule.
- Pas de vrai système de comptes, connexion OAuth, chat, clubs dynamiques, sanctions serveur ou classement mondial en production.
- Le dépôt est public et ne doit pas recevoir de secrets ou de travaux confidentiels.

## Ordre de réalisation

### Phase 0 — Audit et fiabilisation (priorité P0)

1. Lire le dépôt, les issues, les workflows, les tests et la documentation.
2. Établir un inventaire page par page : liens, boutons, formulaires, scripts, traductions, navigation, responsive, erreurs console.
3. Comparer les fonctions annoncées avec les fonctions réellement utilisables.
4. Reproduire et corriger les bugs prioritaires sans casser le site.
5. Mettre à jour `docs/ETAT_AVANCEMENT_GLOBAL.md` avec trois catégories : opérationnel, partiel/prototype, absent.
6. Vérifier les workflows GitHub Actions et le déploiement Pages ; ne pas affirmer qu'un déploiement a réussi avant le statut vert réel.

Livrables : rapport d'audit, tests de non-régression, liste des écarts classés P0/P1/P2.

### Phase 1 — Catalogue mondial des langues (priorité P1)

Objectif : proposer les langues officielles/nationales et les langues régionales ou largement utilisées pour chaque pays et territoire.

1. Récupérer une version identifiée des données Unicode CLDR depuis le dépôt officiel `unicode-org/cldr`, fichier `common/supplemental/supplementalData.xml`.
2. Ajouter la provenance, la version/date, la licence/attribution requise et la méthode de mise à jour.
3. Construire un JSON compact et validé pour pays/territoires et langues.
4. Pour chaque entrée, inclure au minimum : code territoire, nom du territoire, type (pays/territoire si la source permet de l'établir), code langue, nom de langue, statut officiel, pourcentage de population si fourni, source.
5. Distinguer strictement les pays des territoires. Ne jamais transformer le nombre de territoires CLDR en nombre de pays.
6. Ne pas perdre les langues régionales/minoritaires présentes dans les données.
7. Ajouter une page « Langues du monde » avec recherche, filtre pays/territoire, filtre langue et affichage du statut.
8. Ajouter une sélection de pays/langue volontaire. La détection du navigateur peut suggérer une langue ; ne pas imposer de langue à partir d'une adresse IP.
9. Ajouter les langues les plus parlées dans le monde comme raccourcis utiles, avec source et année. Ne pas mélanger le classement mondial des locuteurs avec le statut officiel d'une langue dans un pays.
10. Ajouter tests de structure, doublons, codes invalides, valeurs hors plage, affichage RTL et accessibilité.

Important : le catalogue ne signifie pas que l'interface est traduite dans toutes ces langues. Garder une indication visible des 7 langues d'interface réellement prises en charge aujourd'hui. Ajouter une langue au catalogue sans prétendre qu'elle est intégralement disponible.

Critères d'acceptation :
- Tous les territoires fournis par la source sont représentés ou les exclusions sont documentées.
- Les statuts et pourcentages sont tracés à la source.
- Recherche utilisable sur téléphone et ordinateur.
- Les 7 langues existantes ne régressent pas.
- Les langues non traduites sont marquées « catalogue disponible, traduction de l'interface non disponible ».

### Phase 2 — Traduction réelle du produit (priorité P1)

1. Inventorier tous les textes d'interface, erreurs, notifications, pages, métadonnées et documents.
2. Centraliser les chaînes et éliminer les textes codés en dur progressivement.
3. Construire une pipeline de traduction à la demande ou à la génération, avec cache et contrôle de qualité.
4. Prioriser les langues par usage réel, disponibilité de traducteurs/données et qualité ; ne pas lancer 200 traductions non vérifiées en une seule fois.
5. Protéger les placeholders, le HTML, les liens, les noms propres, les citations et les références.
6. Prévoir une relecture humaine pour les textes sensibles, règles, sécurité, modération et conditions d'utilisation.
7. Traduire les articles, sous-titres, narration audio et métadonnées seulement lorsque le résultat est validé.
8. Afficher la langue originale et permettre de la retrouver.
9. Ajouter tests de complétude, cohérence, RTL et fallback.

### Phase 3 — Authentification et profils (priorité P0 avant comptes publics)

Objectif envisagé : Google, Apple, Microsoft et email/mot de passe, si cela peut être fait avec des coûts maîtrisés et une configuration sûre.

1. Étudier les options d'authentification compatibles Cloudflare Workers/D1 et les conditions des offres gratuites.
2. Produire une comparaison argumentée avant de choisir.
3. Implémenter un fournisseur OIDC éprouvé ou une bibliothèque maintenue ; ne pas écrire une cryptographie maison.
4. Ajouter Google, Microsoft et Apple uniquement après configuration réelle des identifiants OAuth par le propriétaire.
5. Valider chaque jeton côté serveur et vérifier audience, émetteur, signature, expiration, state et nonce.
6. Ajouter sessions sécurisées, CSRF, déconnexion, rotation/révocation, limitation des tentatives et protection contre les attaques automatisées.
7. Pour email/mot de passe : hachage robuste, vérification email et récupération par lien à usage unique ; ne jamais envoyer le mot de passe. Si aucun fournisseur de mail n'est disponible, ne pas afficher une récupération fictive.
8. Collecter le minimum de données. Le numéro de téléphone ne doit pas être obligatoire sans justification documentée.
9. Ajouter suppression de compte, export, durée de conservation et politique de confidentialité avant toute inscription réelle.
10. Tester tous les parcours de bout en bout avec comptes de test, sans stocker de données réelles dans les tests.

Bloqueur : les fournisseurs OAuth demandent des applications/identifiants configurés par le propriétaire. Certains stores et services imposent âge minimum, frais ou accord d'un adulte. L'agent ne doit pas contourner ces règles.

### Phase 4 — Profils, clubs, défis, points et classement (priorité P1)

1. Profils avec pseudonyme, avatar non sensible, langue et paramètres de confidentialité.
2. Vérification du pseudonyme et des contenus contre harcèlement, haine, menaces, appels à la violence et usurpation.
3. Clubs thématiques avec capacité configurable et règles visibles.
4. Défis hebdomadaires, quiz, projets créatifs et activités d'apprentissage.
5. Soumissions et validation côté serveur.
6. Points accordés uniquement par événements vérifiés et inscrits dans un ledger immuable.
7. Classements hebdomadaires et globaux avec options de confidentialité et anti-triche.
8. Prévoir signalement, modération humaine et recours avant ouverture publique.
9. Ne pas ajouter de paris avec argent, loot boxes payantes, mécanismes de hasard monétisés ou pression addictive.
10. Ne pas afficher un classement mondial tant qu'il n'est pas calculé côté serveur et protégé contre la fraude.

### Phase 5 — Modération, sanctions et protection (priorité P0 avant communauté)

1. Règles de communauté lisibles et exemples interdits.
2. Signalement de pseudonymes, commentaires, profils, projets et médias.
3. File de modération avec priorité et traçabilité.
4. Sanctions graduées : avertissement, restriction temporaire, suspension, bannissement permanent si nécessaire.
5. Motif communiqué, durée, date de fin et procédure de contestation.
6. Contrôles de débit et anti-spam côté serveur.
7. Bannissement de compte possible après vérification ; bannissement appareil uniquement si une méthode légale, proportionnée et respectueuse de la vie privée est démontrée. Ne jamais collecter IMEI/MAC/numéro de série.
8. L'adresse IP peut être un signal temporaire de limitation, jamais la seule base d'une sanction durable.
9. Limiter les contacts non sollicités et protéger les utilisateurs mineurs. Pas de messagerie privée ouverte par défaut.
10. Prévoir revue humaine et gestion des faux positifs.

### Phase 6 — Atelier de création (priorité P1)

Faire évoluer les prototypes existants vers un espace de création progressif :
- création de sites web et applications ;
- petits jeux web, projets Godot et Unity ;
- outils de scripts Python ;
- création de médias et documents ;
- modèles de départ, prévisualisation et export ;
- sauvegarde privée et contrôle de partage ;
- collaboration par projet seulement après authentification et permissions fiables.

Ne jamais exécuter le code envoyé par un utilisateur sur le serveur principal. Utiliser un bac à sable isolé avec limites CPU/mémoire/temps, réseau désactivé par défaut et quotas. Expliquer clairement ce qui est un modèle de départ et ce qui est un éditeur fonctionnel.

### Phase 7 — Ville virtuelle et espaces interactifs (priorité P2)

1. Définir d'abord une version légère 2D/3D qui fonctionne sur tablette et ordinateur.
2. Charger les scènes à la demande et limiter textures, polygones, animations et effets.
3. Ajouter un mode faible performance et respecter `prefers-reduced-motion`.
4. Ne pas charger une scène lourde sur la page d'accueil.
5. Tester sur matériel d'entrée de gamme et mesurer les performances avant d'ajouter des fonctions.
6. Ne pas prétendre qu'une ville multijoueur existe sans serveur temps réel, synchronisation, modération et tests de charge.

### Phase 8 — Médias, stockage et rétention (priorité P1)

1. Définir une politique de conservation claire (durée, taille, suppression, export).
2. Comparer les offres gratuites de stockage objet et leurs limites actuelles.
3. Ne pas utiliser GitHub Pages comme stockage de fichiers utilisateurs.
4. Prévoir quotas, types MIME autorisés, antivirus/validation, limites de taille et liens temporaires.
5. Les documents et vidéos ne sont conservés « un mois ou plus » que si le stockage et la politique sont réellement configurés.
6. Ne jamais promettre une disponibilité permanente avec des quotas gratuits.

### Phase 9 — Application installable et stores (priorité P2)

- Maintenir une PWA propre pour Android, iOS/iPadOS et ordinateur.
- Préparer plus tard les wrappers natifs et les builds Android/iOS/Windows si nécessaire.
- Distinguer « installable depuis le navigateur » de « publiée dans un store ».
- L'App Store et Google Play peuvent exiger comptes développeur, âge minimum, frais, vérifications et revue. Ne pas prétendre qu'une app est publiée avant approbation.
- La publication doit être faite par un titulaire légalement éligible, avec accord parental si nécessaire.
- Pour l'instant, privilégier la PWA gratuite et testable.

### Phase 10 — Exploitation et observabilité (priorité P1)

1. Déployer le Worker uniquement après validation, avec une procédure reproductible.
2. Mettre en place environnements de test et production séparés si les limites gratuites le permettent.
3. Ajouter health checks, métriques non personnelles, alertes et journaux sans secrets.
4. Documenter les limites des offres gratuites et les seuils de quota.
5. Prévoir sauvegarde et restauration D1, migrations versionnées et tests de restauration.
6. Prévoir limitation de débit et dégradation gracieuse lorsque les services externes sont indisponibles.
7. Ne jamais annoncer une disponibilité 24/7 sans supervision et garanties adaptées.

## Ordre de livraison conseillé

1. Audit et corrections P0.
2. Catalogue mondial des langues.
3. Traduction réelle et validation.
4. Choix d'authentification et prototype privé.
5. Modération et protection des mineurs.
6. Profils et clubs privés de test.
7. Défis et points côté serveur.
8. Atelier et stockage sécurisé.
9. Ville virtuelle légère.
10. Préparation des stores.

## Format obligatoire de chaque Pull Request

- Problème corrigé.
- Fonction ajoutée ou modifiée.
- Fichiers principaux touchés.
- Tests exécutés avec résultats réels.
- Tests non exécutés et raison.
- Captures ou étapes de test manuel si interface.
- Risques et limites connus.
- Étapes qui nécessitent une action du propriétaire.
- Confirmation qu'aucun secret ou donnée personnelle n'a été ajouté.

## Prompt de lancement à donner à l'agent

« Lis intégralement AGENTS.md, README.md, docs/ETAT_AVANCEMENT_GLOBAL.md et docs/PLAN_AGENT_ZYVERIQ.md. Commence par un audit factuel du dépôt et des workflows. N'affirme aucune fonction sans la vérifier. Ensuite, traite les phases dans l'ordre de priorité, en lots indépendants et testés. Pour la première PR de réalisation, termine l'audit et construis le catalogue mondial pays/territoires/langues depuis Unicode CLDR, avec attribution et tests. Ne touche pas à la production, ne fusionne pas de PR, ne publie pas de communauté et ne demande jamais de secret dans le chat. Fournis un rapport clair en français et indique tous les blocages nécessitant le propriétaire. »