# Règles strictes de qualité et de publication

Statut : politique de validation. Ces règles ne constituent pas une garantie d'absence totale de défauts.

## 1. Règle de protection absolue
- Ne jamais publier directement depuis une branche de travail.
- Toute modification passe par une branche dédiée et une pull request.
- Ne jamais fusionner automatiquement une pull request.
- La branche `main` et le site public restent inchangés tant que la validation humaine n'est pas donnée.
- En cas de doute, de test manquant ou de résultat ambigu : publication bloquée.

## 2. Conditions obligatoires avant toute fusion
Toutes les conditions suivantes doivent être vraies sur le dernier commit exact de la pull request :
1. Tests unitaires et tests d'intégration réussis.
2. Analyse statique Python et JavaScript réussie.
3. Analyse de sécurité (Bandit, CodeQL et recherche de secrets) réussie.
4. Audit des dépendances sans vulnérabilité connue non acceptée.
5. Tests navigateur sur toutes les pages HTML, sans erreur JavaScript ni lien interne cassé.
6. Tests fonctionnels des parcours essentiels : navigation, langues, articles, audio, défis, atelier et sauvegardes.
7. Tests PWA en ligne et hors ligne.
8. Tests responsive sur mobile, tablette et ordinateur.
9. Vérification des ressources : images, scripts, styles, polices, médias et fichiers JSON référencés.
10. Vérification des pages 404, des chemins GitHub Pages et des liens externes critiques.
11. Comparaison visuelle et fonctionnelle avec la version publique actuelle : aucune régression non acceptée.
12. Vérification que les données privées, secrets, fichiers de travail et informations personnelles ne sont pas publiés.

## 3. Exigences de tests
- Tester le dernier commit de la PR, pas un ancien commit.
- Tester aussi la combinaison de la PR avec la dernière version de `main`.
- Chaque test doit échouer avec un code non nul si une condition échoue.
- Aucun test essentiel ne doit être ignoré, neutralisé ou transformé en simple avertissement pour obtenir un résultat vert.
- Les tests doivent couvrir les cas normaux, les entrées invalides, les erreurs réseau, les fichiers manquants et les états hors ligne.
- Les tests doivent vérifier les résultats observables, pas seulement la présence d'un bouton ou d'un fichier.
- Toute correction doit être suivie d'une nouvelle exécution complète des contrôles.

## 4. Changements à haut risque
Les modifications des workflows, dépendances, service worker, routage, stockage, authentification, formulaires, génération de fichiers et configuration GitHub Pages nécessitent :
- une revue ciblée du diff ;
- des tests de non-régression dédiés ;
- une vérification des effets sur les autres pages et fonctions ;
- une procédure de retour arrière documentée.

## 5. Déploiement prudent
- Préparer un artefact de publication depuis le commit validé.
- Vérifier les chemins et ressources dans un environnement de prévisualisation équivalent à GitHub Pages.
- Publier uniquement après validation explicite.
- Après publication, contrôler immédiatement les pages principales, les ressources, les liens, la console navigateur et les parcours essentiels.
- Si une anomalie critique apparaît, revenir au dernier commit stable et vérifier le retour arrière.
- Ne jamais déclarer le site « ultra fiable », « sans bug » ou « terminé à 100 % » sur la seule base de CI verte.

## 6. Limites et transparence
Les tests automatisés réduisent les risques mais ne prouvent pas l'absence de tous les bugs. Les tests de charge, les tests multi-navigateurs réels, la revue humaine et la surveillance après publication restent nécessaires. Une règle de protection GitHub sur `main` doit aussi être vérifiée dans les paramètres du dépôt ; si elle n'est pas accessible ou confirmée, considérer cette protection comme non vérifiée et ne pas prétendre qu'elle est active.

## 7. Journal de validation
Pour chaque version candidate, consigner :
- commit exact et branche ;
- date des tests ;
- résultats de chaque contrôle ;
- anomalies connues et risques résiduels ;
- décision explicite : bloquée, prête pour revue, ou autorisée à publier ;
- vérification après déploiement et, si nécessaire, retour arrière.
