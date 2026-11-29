# Principes d'apprentissage, de simulation et de veille de Zyveriq

Statut : principes de conception. Ce document ne signifie pas que les mécanismes décrits sont déjà implémentés.

## 1. Apprendre de ses erreurs sans les répéter

Chaque erreur technique reproductible doit alimenter un registre de problèmes :
- date, version/commit et composant concernés ;
- symptôme observable et étapes minimales pour reproduire ;
- impact et niveau de gravité ;
- cause racine confirmée ou encore hypothétique ;
- correction proposée, responsable et statut ;
- test de non-régression qui doit échouer avant la correction et réussir après ;
- décision de clôture et éventuelles limites restantes.

Règles :
- Ne jamais enregistrer de mot de passe, token, clé API, contenu privé ou donnée personnelle inutile dans ce registre.
- Dédupliquer les erreurs similaires et relier les incidents à leur cause commune.
- Distinguer un fait observé d'une hypothèse. Ne pas déclarer une cause racine sans preuve.
- Après une correction, ajouter un test automatisé ou une vérification reproductible.
- En cas de régression, revenir à la dernière version stable (rollback) et documenter l'incident.
- Revoir périodiquement les erreurs récurrentes pour corriger le système, pas seulement le symptôme.
- Ne pas prétendre qu'un système apprend tout seul : toute automatisation doit être décrite, testée, limitée et supervisée.

## 2. Veille sur le Web et les réseaux sociaux

Zyveriq peut observer les tendances publiques de la technologie, de l'IA, du jeu vidéo et de la création numérique afin de repérer les sujets importants. La veille sert à informer et à produire des analyses, pas à surveiller des personnes.

Sources et méthode :
- Privilégier les flux RSS, sites officiels, communiqués, blogs techniques, dépôts publics et API officielles autorisées des plateformes.
- Respecter les conditions d'utilisation, quotas, règles d'accès, droits d'auteur et restrictions techniques de chaque source. Ne pas contourner connexion, paywall, CAPTCHA, limitation ou protection anti-robot.
- Ne pas aspirer massivement des profils, messages privés, listes de contacts ou données personnelles. Ne pas profiler des utilisateurs, en particulier des mineurs.
- Collecter le minimum nécessaire : sujet, URL publique, source, date, extrait bref si autorisé et statut de vérification. Prévoir durée de conservation et suppression.
- Une publication sociale isolée n'est pas une preuve. Chercher une confirmation indépendante, remonter si possible à la source primaire et comparer les dates.
- Étiqueter clairement : confirmé, rapporté par une source, rumeur non vérifiée, opinion ou hypothèse. Ne jamais transformer une rumeur en fait.
- Signaler les contenus sponsorisés, conflits d'intérêts et contenus générés par IA lorsque cela est connu.
- Respecter le droit de citation : extraits courts, attribution et lien vers l'original ; ne pas republier intégralement textes, images, vidéos ou musiques sans autorisation.
- Prévoir une validation éditoriale humaine avant toute publication sensible, accusation, information sur une personne ou sujet pouvant nuire à quelqu'un.

Les tendances peuvent être résumées sous forme agrégée (thèmes émergents, fréquence approximative, évolution dans le temps), sans classement ni profilage de personnes. Les indicateurs ne doivent pas devenir une mesure de la valeur des individus.

## 3. Adaptation et amélioration continue

Utiliser une boucle contrôlée :
1. Observer un problème ou un besoin à partir de retours volontaires, tests et sources publiques fiables.
2. Formuler une hypothèse explicite.
3. Estimer bénéfice, coût, risques et effets secondaires.
4. Construire un petit changement isolé.
5. Tester automatiquement et sur les formats d'écran concernés.
6. Comparer les résultats à des critères définis à l'avance.
7. Garder, corriger ou annuler le changement.
8. Noter la leçon et ajouter un test de non-régression.

Prévoir des mécanismes de repli si un fournisseur, une API, un modèle IA ou le stockage tombe en panne. La plateforme doit rester sûre et expliquer clairement ce qui est indisponible.

## 4. Le Jeu de la vie et les simulations

Le Jeu de la vie de Conway peut inspirer la ville virtuelle et des simulations d'écosystèmes :
- entités abstraites avec états explicites ;
- règles locales simples et documentées ;
- évolution par étapes reproductibles ;
- possibilité de mettre en pause, réinitialiser et inspecter une simulation ;
- limites de calcul, de mémoire et de durée pour éviter les ralentissements.

Il s'agit d'une simulation, pas d'une représentation exacte de la société ni d'une intelligence autonome. Ne pas simuler ou prédire le comportement de personnes réelles à partir de leurs données personnelles. Montrer clairement les hypothèses et limites du modèle.

## 5. Stratégie, influence et persuasion éthiques

- Effet de levier : chercher les petites corrections qui éliminent une cause importante de problèmes (l'« effet papillon » est une métaphore de sensibilité, pas une garantie qu'un petit changement produira un grand résultat).
- Pareto : utiliser la règle 80/20 comme hypothèse de priorisation à vérifier avec les données, jamais comme loi universelle.
- Théorie des contraintes : identifier le principal goulot d'étranglement avant d'accélérer les autres parties.
- Pensée systémique : évaluer les effets sur l'ensemble du produit, pas seulement sur une page ou un indicateur.
- Défense en profondeur : plusieurs protections indépendantes plutôt qu'une seule barrière.
- Influence positive : construire confiance, réputation, utilité, accessibilité et communauté par la qualité et la transparence.
- Persuasion honnête : expliquer les bénéfices et les limites, proposer des choix compréhensibles et laisser chacun libre de refuser.

Interdictions de conception : fausse urgence, compte à rebours trompeur, consentement forcé, options de refus cachées, notifications culpabilisantes, mécanismes addictifs, manipulation émotionnelle ou exploitation des vulnérabilités. Une métrique d'engagement ne justifie jamais de dégrader le bien-être ou la sécurité, surtout pour les mineurs.

## 6. Mesures et gouvernance

Pour chaque nouvelle fonction, documenter :
- besoin utilisateur et hypothèse ;
- données strictement nécessaires et base/autorisation de leur utilisation ;
- risques de sécurité, vie privée, accessibilité et effets sur les mineurs ;
- critères de réussite mesurables ;
- tests, surveillance proportionnée et durée de conservation ;
- responsable de validation, mécanisme d'arrêt et procédure de retour arrière.

Préférer des mesures agrégées : taux de tests réussis, erreurs techniques par version, disponibilité, retours volontaires et tendances éditoriales. Éviter les identifiants persistants et le suivi individuel lorsqu'ils ne sont pas indispensables. Ne pas utiliser les données de navigation externes pour profiler les mineurs.

Les systèmes de modération automatisée peuvent aider à prioriser, mais ne doivent pas être l'unique arbitre des sanctions importantes. Prévoir explication, examen humain et recours. Appliquer également `docs/CONFORMITE_FRANCE_UE_MINEURS_DSA_RGPD.md` et les règles de confidentialité de `AGENTS.md`.

## 7. Références de conception

- John Horton Conway, « The Game of Life » : automate cellulaire, utilisé ici comme inspiration de simulation.
- Unicode CLDR et sources officielles : pour les données linguistiques déjà prévues dans le projet.
- CNIL, fiche pratique sur la collecte de données par moissonnage : https://www.cnil.fr/fr/node/165906
- Commission européenne, lignes directrices sur la protection des mineurs en ligne (DSA, 2025) : https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A52025XC05519

Les titres « La loi de la vie » et « Influence et persuasion » peuvent désigner plusieurs ouvrages. Ce document applique des principes généraux et ne prétend pas résumer un livre précis dont l'auteur et l'édition ne sont pas identifiés.
