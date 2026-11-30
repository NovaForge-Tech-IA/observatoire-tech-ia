# Audit Unslop — Zyveriq

Date : 30 novembre 2026  
Outil : [unslop de Damir Sokolovsky](https://github.com/heydamir/unslop) — skill et références copiés dans `.agents/skills/unslop/`, licence CC BY 4.0 et attribution conservées.

## Direction retenue

- **Produit :** média indépendant qui explique l'actualité technologique, l'IA et le jeu vidéo à partir de sources vérifiables.
- **Caractère :** éditorial, rigoureux, calme.
- **Univers :** salle de rédaction et instruments de veille, pas un tableau de bord de science-fiction.
- **Moments :** titres d'articles et médias documentaires ; les sources et statuts restent lisibles et sobres.
- **Signature :** repère de veille discret, avec une seule couleur d'accent et des icônes de navigation cohérentes.

## Audit statique initial — page d'accueil

Analyse du code de `site/index.html`, pas une capture d'écran. Elle ne prétend donc pas remplacer un contrôle visuel dans un navigateur.

- **Couleurs :** plusieurs couches historiques de CSS définissent des palettes différentes ; 11 occurrences de dégradés sont présentes dans le fichier, dont plusieurs règles anciennes ensuite surchargées.
- **Cohérence :** 11 déclarations `!important` et plusieurs styles redéfinis rendent la cascade difficile à maintenir.
- **Icônes :** navigation utilisant des caractères Unicode différents plutôt qu'un jeu d'icônes homogène.
- **Typographie :** hiérarchie correcte mais titres et éléments de navigation héritent de styles multiples ; libellés de navigation en capitales.
- **Mise en page :** largeur de contenu plafonnée à 1 050 px dans la dernière couche ; barre latérale et navigation changent plusieurs fois de comportement selon les anciennes règles.
- **Mouvement :** aucune règle `transition: all` détectée ; prise en charge de la réduction des animations déjà présente.
- **Contenu :** la promesse éditoriale et les sources sont explicites ; ne pas inventer de statistiques ou de fonctions.
- **Mesures statiques :** 77 050 caractères, 10 caractères Unicode décoratifs détectés, 11 gradients, 11 `!important`, 4 styles inline, 14 titres HTML et 9 blocs script.

## Modifications de cette première passe

- Ajout du skill Unslop original et de ses références textuelles et scripts dans `.agents/skills/unslop/`.
- Ajout d'une feuille `site/unslop.css` qui unifie les couleurs neutres, les contrôles, les cartes, les états clavier, les espacements principaux et les points de rupture.
- Conservation du nom, du logo, des destinations de navigation, des contenus et de l'ordre des sections.
- La navigation reçoit des SVG cohérents à la place des glyphes disparates.
- Aucun service payant, API, image distante ou nouvelle fonction produit n'est ajouté.

## Neuf passes

1. Espacement : navigation et contrôles normalisés ; reste à vérifier visuellement sur les pages secondaires.
2. Couleurs : chrome neutre, accent unique et couleurs sémantiques atténuées.
3. Icônes : SVG au même format et à la même épaisseur.
4. Texte : promesse éditoriale conservée, aucun chiffre ni témoignage inventé.
5. Typographie : titres éditoriaux, texte d'interface lisible.
6. Mise en page : largeur utile élargie et navigation mobile horizontale.
7. Détails : bordures fines, cartes sans ombres décoratives, états actifs sobres.
8. Visuels : aucun visuel artificiel ajouté ; les médias existants restent la matière principale.
9. Mouvement : transitions ciblées et respect de `prefers-reduced-motion`.

## Vérifications restantes

- Exécuter les tests CI complets et le test navigateur sur la branche.
- Faire une capture réelle desktop/mobile et comparer avant/après si l'environnement de navigateur le permet.
- Étendre l'audit aux pages Atelier, Éditeur, Méthode et Pilotage avant d'affirmer que tout le produit est homogène.
- Les images binaires de démonstration du dépôt amont ne sont pas copiées ; les fichiers textuels, scripts et licence sont inclus.
