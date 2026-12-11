# Dossier de préparation à la mise en production — Zyveriq

Date de préparation : 2026-12-11  
Périmètre : stabilisation et sécurité uniquement. Ce document ne constitue pas une autorisation de déploiement.

## 1. État vérifié

- La PR #108 est une branche de travail ; ne pas supposer que ses changements sont en production.
- Sur le commit contrôlé `bbbf4dc32bd80c1cb323a84e6f91313c406b810e`, les trois workflows GitHub rapportés étaient terminés avec succès : tests Worker, tests/qualité, analyse avancée.
- La migration `worker/migrations/0004_user_blocks.sql` crée la table `user_blocks` et son index. Elle n'a pas été appliquée à la base de production lors de cet audit.
- Les limites configurées dans Wrangler (300 requêtes/IP/minute et 120 requêtes/utilisateur/minute) ne deviennent actives qu'après déploiement du Worker avec les bindings correspondants.
- La connexion Logto de bout en bout avec un vrai compte et le parcours de restauration D1 restent à tester.
- Les pages juridiques sont des brouillons et doivent être relues/validées par un adulte responsable et un professionnel compétent avant lancement public.

## 2. Conditions préalables bloquantes

Ne pas déployer tant que chaque point n'est pas vérifié et consigné :

- [ ] Confirmer que la PR et son commit de tête sont ceux qui ont été testés ; relancer CI après tout nouveau commit.
- [ ] Vérifier que les deux `namespace_id` Rate Limiting sont uniques dans le compte Cloudflare et que la version Wrangler utilisée prend en charge les bindings.
- [ ] Vérifier les quotas, leurs limites réelles et leurs effets sur les utilisateurs partageant une même adresse IP.
- [ ] Effectuer un test de connexion Logto complet en environnement de préproduction : connexion, callback, jeton, audience, issuer, expiration, déconnexion et refus d'un jeton invalide.
- [ ] Vérifier CORS, les origines autorisées, les méthodes HTTP et les permissions de chaque route protégée.
- [ ] Confirmer le schéma D1 attendu et l'ordre des migrations.
- [ ] Créer une sauvegarde D1 avant toute migration et vérifier son intégrité.
- [ ] Restaurer cette sauvegarde dans une base de préproduction distincte et exécuter les tests applicatifs.
- [ ] Vérifier les procédures de modération, signalement, blocage, suppression et gestion d'incident avant d'ouvrir des fonctions sociales supplémentaires.
- [ ] Faire relire confidentialité, conditions, règles et protections des mineurs avant publication.
- [ ] Obtenir l'approbation explicite du responsable adulte du projet pour toute opération de production.

## 3. Sauvegarde D1 — procédure à valider en préproduction

1. Identifier précisément le compte, la base D1, son identifiant et l'environnement ciblé.
2. Utiliser la procédure officielle Cloudflare/Wrangler adaptée à la version installée pour exporter la base.
3. Stocker l'export dans un emplacement privé à accès restreint ; chiffrer le fichier au repos.
4. Ne jamais déposer une sauvegarde contenant des données personnelles dans un dépôt Git public ou dans des journaux CI.
5. Contrôler que le fichier exporté est lisible et non vide ; conserver date, taille, empreinte SHA-256 et responsable de l'opération.
6. Restaurer une copie dans une base de préproduction distincte ; vérifier les tables, contraintes, index et parcours applicatifs.
7. Documenter la durée de restauration et les éventuelles pertes de données.
8. Ne pas lancer de migration en production avant réussite documentée de cette restauration.

Commandes indicatives à adapter et valider sur une base non-production :
- `wrangler d1 export <DATABASE_NAME> --remote --output <BACKUP_FILE>`
- Restaurer uniquement dans une base de test dédiée, après vérification de la syntaxe de la version Wrangler installée.

Ne pas placer de nom de base sensible, identifiant de compte, jeton ou secret dans ce document.

## 4. Plan de migration et retour arrière

- Tester la migration `0004_user_blocks.sql` sur une copie de préproduction.
- Vérifier les clés étrangères vers `users(id)`, la contrainte empêchant l'auto-blocage et l'index de recherche.
- Tester création, consultation privée, suppression/déblocage, limites de fréquence et filtrage réciproque.
- Prévoir un point de restauration avant migration.
- Ne pas supposer qu'une migration SQL est réversible automatiquement. Préparer une stratégie de restauration depuis la sauvegarde et tester cette stratégie.
- Déployer le Worker uniquement après validation du code, des bindings et du schéma attendu.
- Après déploiement autorisé : tester immédiatement health check, authentification, routes publiques/protégées, quotas, erreurs 429, logs sans données sensibles et métriques.
- En cas d'échec : interrompre le déploiement, revenir à la version Worker précédente si possible, restaurer D1 uniquement selon le plan testé, puis vérifier les données avant réouverture.

## 5. Contrôles de sécurité post-déploiement

- [ ] Aucun secret dans le dépôt, les bundles navigateur, les journaux ou les réponses API.
- [ ] JWT vérifiés côté serveur (signature, issuer, audience, expiration et algorithme autorisé).
- [ ] Refus des accès sans authentification et sans scope requis.
- [ ] CORS limité aux origines exactes nécessaires.
- [ ] Limites par IP et par compte testées, y compris les réponses 429/503.
- [ ] Limites spécifiques prévues pour les opérations coûteuses.
- [ ] Taille, type et contenu des corps de requête validés côté serveur.
- [ ] Sauvegarde/restauration et suppression des données testées.
- [ ] Alertes et procédure de réponse aux incidents documentées.
- [ ] Tests de sécurité non destructifs effectués uniquement sur environnement autorisé.

## 6. Limites connues

- Les limites Workers Rate Limiting sont approximatives et distribuées par emplacement Cloudflare ; elles ne constituent pas une limite globale parfaitement synchronisée ni une protection DDoS complète.
- Les utilisateurs partageant une IP peuvent partager le quota IP.
- Les quotas ne remplacent ni WAF, ni surveillance, ni limites spécifiques aux opérations coûteuses.
- Le blocage dans la table D1 ne signifie pas que les publications, commentaires, messages privés ou vidéos sont prêts.
- Aucun lancement de messagerie ou d'upload vidéo ouvert n'est couvert par ce dossier.
- Un résultat CI vert ne prouve pas la conformité juridique, la sécurité absolue ni le bon fonctionnement de tous les parcours réels.

## 7. Décision de mise en production

Statut actuel : **NON AUTORISÉ — préparation et vérifications restantes**.

Aucune fusion, migration D1 distante, modification de secret, modification de domaine ou mise en production n'est autorisée par ce document. Toute décision doit être prise explicitement après revue des preuves, sauvegarde restaurable et validation du responsable adulte.
