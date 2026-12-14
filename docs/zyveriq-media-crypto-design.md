# Zyveriq — spécification de sécurité des messages et des extraits vidéo

Statut : spécification technique, pas une fonctionnalité déployée. Aucun message privé ni téléversement vidéo ne doit être présenté comme disponible tant que l'implémentation et les tests de bout en bout ne sont pas terminés.

## Messages privés : chiffrement de bout en bout

### Objectif

Le serveur ne doit recevoir que du texte chiffré et les métadonnées strictement nécessaires. Les clés privées restent sur les appareils des participants. Le serveur ne doit jamais pouvoir déchiffrer le contenu.

### « 16 dimensions »

Ne pas empiler 16 chiffrements artificiels : cela augmente les risques d'erreur sans garantir une meilleure sécurité. Traduire cette demande en 16 garanties contrôlables :

1. Chiffrement de bout en bout.
2. Génération cryptographique des clés avec Web Crypto.
3. Échange de clés authentifié.
4. Dérivation de clés par HKDF.
5. Chiffrement authentifié AES-256-GCM (ou protocole audité équivalent).
6. Nonce unique par clé, jamais réutilisé.
7. Aléa cryptographique via crypto.getRandomValues, jamais Math.random.
8. Identifiant unique de message.
9. Données associées authentifiées (conversation, expéditeur, version du protocole).
10. Protection contre la modification et le rejeu.
11. Vérification/empreinte des clés des contacts.
12. Rotation et révocation des clés.
13. Gestion sûre des appareils multiples.
14. Sauvegardes chiffrées facultatives dont la clé reste sous contrôle de l'utilisateur.
15. Limitation des métadonnées conservées côté serveur.
16. Tests indépendants, audit de sécurité et procédure de mise à jour du protocole.

### Exigences de protocole

- Préférer une implémentation reconnue et auditée du protocole Signal (X3DH/PQXDH et Double Ratchet selon disponibilité et compatibilité) plutôt que d'inventer un protocole propriétaire.
- Ne pas prétendre avoir une confidentialité persistante (forward secrecy) ou une sécurité post-quantique sans protocole et bibliothèque qui la fournissent réellement.
- Chaque message doit avoir une clé/nonce correctement gérés selon le protocole. Toute réutilisation de nonce AES-GCM avec la même clé est un défaut critique.
- Les messages ne doivent pas être envoyés en clair dans les journaux, les rapports d'erreur, les notifications push ou les outils analytiques.
- Le serveur peut appliquer des limites de taille, de fréquence et de stockage, mais ne peut pas analyser le contenu E2EE. La modération doit donc prévoir le signalement volontaire avec partage explicite du message concerné, en plus des contrôles de compte et de comportement.
- Les notifications doivent être génériques (« Nouveau message »), sans contenu privé.
- Les utilisateurs doivent pouvoir vérifier les appareils et retirer une session compromise.

### Tests obligatoires

- Vecteurs de test connus de la bibliothèque/protocole retenu.
- Chiffrement/déchiffrement sur deux appareils et navigateurs différents.
- Mauvaise clé, ciphertext tronqué, tag invalide et données associées modifiées : rejet.
- Nonces/identifiants distincts et gestion correcte des collisions.
- Rejeu, ordre de livraison, doublons, perte réseau et reconnexion.
- Rotation, ajout/retrait d'appareil et récupération.
- Vérifier que le serveur, les logs et les notifications ne voient jamais le texte clair.
- Audit indépendant avant ouverture au public.

## Vidéos : téléverser uniquement l'extrait choisi

### Parcours

1. L'utilisateur sélectionne une vidéo locale.
2. Le navigateur affiche un aperçu et des curseurs de début/fin.
3. L'utilisateur choisit l'extrait et confirme.
4. Le navigateur produit un nouveau fichier contenant uniquement l'extrait.
5. Seul ce nouveau fichier est téléversé.
6. Le serveur valide le conteneur, le codec, la durée, la taille et le type réel du fichier; il ne fait pas confiance au nom ou au Content-Type déclaré.
7. Le média est analysé contre les fichiers malveillants et les abus, puis stocké avec des limites de quota, une durée de conservation et une suppression utilisateur.

### Contraintes

- Le découpage doit se faire localement avant l'envoi. Ne pas téléverser le fichier source complet pour le découper ensuite sur le serveur.
- Utiliser une chaîne de traitement maintenue (par exemple FFmpeg compilé pour WebAssembly) après vérification de sa taille, de sa licence et de ses performances sur les appareils modestes.
- Si le navigateur ne peut pas produire l'extrait, expliquer la limite et ne pas envoyer silencieusement l'original.
- Définir des plafonds de durée, résolution, taille et fréquence d'envoi; aucune promesse de stockage/flux illimité.
- Vérifier les fichiers côté serveur, générer des miniatures sûres et éviter le HTML/JS actif dans les médias.
- Les vidéos ne doivent pas être mises en cache par le service worker.
- Ajouter signalement, blocage, suppression, modération humaine, protection contre le spam et contrôles adaptés aux mineurs avant d'activer les téléversements publics.

## Quotas API et anti-abus — branche de travail

Le Worker ajoute deux plafonds Cloudflare par fenêtre de 60 secondes :

- **Par adresse IP : 300 unités/minute**, partagées entre les routes API. Le contrôle est effectué avant l'accès aux routes et à D1. Les pré-vérifications CORS et la route de santé ne consomment pas ce quota.
- **Par compte authentifié : 120 unités/minute**, sur les routes qui vérifient le jeton du compte.
- Les actions sensibles conservent des plafonds plus stricts par opération dans D1 : signalements, participations, création de clubs et blocages. Ces plafonds horaires/quotidiens ne sont pas remplacés par les plafonds minute.
- En dépassement, l'API renvoie HTTP 429 et `Retry-After: 60`. Si le service de limitation configuré échoue, l'API concernée répond temporairement 503 plutôt que de laisser passer sans protection.

### Limites connues et protections complémentaires

- Le Rate Limiting binding Cloudflare est **approximatif et compté séparément par centre de données Cloudflare** : il réduit les rafales, mais ne constitue pas un compteur strict mondial. Des requêtes peuvent dépasser le seuil pendant la propagation des compteurs.
- Le plafond IP peut être partagé par des personnes derrière le même réseau (famille, école, entreprise). Il faut surveiller les faux positifs et ajuster prudemment le seuil.
- Ce mécanisme intervient après le démarrage du Worker. Il ne remplace pas les protections Cloudflare DDoS/WAF/règles de limitation au bord du réseau, ni les plafonds de dépenses et d'usage du compte.
- Les limites doivent être calibrées avec des tests de charge et des mesures réelles avant ouverture large. Ne jamais bloquer un compte sur la seule base d'une adresse IP partagée.
- Les opérations coûteuses (recherche lourde, génération IA, traitement vidéo, upload, messages) devront recevoir des coûts pondérés et des quotas spécifiques avant leur activation.
- Ces bindings sont configurés dans Wrangler mais ne sont pas actifs en production tant que le Worker n'a pas été déployé avec cette configuration.

## Ordre de réalisation

1. Choisir et auditer la bibliothèque E2EE; ne pas créer un chiffrement maison.
2. Construire et tester le cycle de vie des identités et appareils.
3. Construire l'API de transport qui ne stocke que des enveloppes chiffrées.
4. Construire le découpage vidéo local et ses tests sur Android/desktop.
5. Construire validation, quotas, stockage privé, signalements et modération.
6. Tests de sécurité et revue indépendante.
7. Activation graduelle seulement après validation d'un responsable adulte et vérification des obligations applicables.

## Critère de lancement

Les fonctions restent désactivées tant que les tests, la gestion des clés, la modération, les limites de stockage, les suppressions et la réponse aux incidents ne sont pas opérationnels. Cette spécification ne constitue pas une preuve de conformité juridique ni un audit cryptographique.
