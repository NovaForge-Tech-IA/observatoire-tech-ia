# Zyveriq — garde-fous juridiques France / Union européenne

**Statut :** cahier de conformité technique à vérifier avant toute ouverture de comptes ou de contenus publiés par les utilisateurs.  
**Portée :** document de conception, pas un avis juridique ni une déclaration de conformité. La qualification exacte du service, les traitements réellement effectués, l'âge des utilisateurs, les contrats fournisseurs et les seuils légaux doivent être examinés avec un adulte responsable et, avant lancement commercial ou communautaire, un professionnel compétent.

## 1. Règle de lancement

Tant que les points bloquants de cette page ne sont pas vérifiés, Zyveriq reste un site éditorial/PWA et des prototypes locaux. Ne pas activer publiquement l'inscription, les profils publics, les commentaires, les groupes, les messages, les publications utilisateurs, les classements liés à des comptes ou les sanctions de comptes.

Une table SQL, un bouton ou une route API ne constitue pas une fonctionnalité conforme et prête à être ouverte.

## 2. Données personnelles — RGPD et loi Informatique et Libertés

Avant chaque nouveau traitement, consigner :
- la finalité précise et la base légale retenue ;
- les catégories de données strictement nécessaires ;
- les personnes concernées et les destinataires ;
- le fournisseur/sous-traitant et les transferts éventuels hors EEE ;
- la durée de conservation et la procédure de suppression ;
- les mesures de sécurité et les personnes ayant accès aux données.

Principes à traduire dans le code :
1. **Minimisation :** ne pas demander de numéro de téléphone, date de naissance complète, adresse, carnet de contacts, IMEI, adresse MAC ou numéro de série matériel sans nécessité démontrée et base légale valable.
2. **Finalité :** ne pas réutiliser les données de connexion, de modération ou de sécurité pour la publicité ou le profilage.
3. **Conservation limitée :** définir une durée par catégorie ; supprimer ou anonymiser automatiquement à échéance, sauf obligation légale documentée.
4. **Sécurité :** contrôle d'accès serveur, chiffrement en transit, secrets hors dépôt, journaux expurgés, sauvegardes protégées et procédure d'incident.
5. **Droits :** prévoir un canal accessible pour les demandes d'accès, rectification, effacement, limitation, opposition et portabilité lorsque ces droits s'appliquent ; vérifier l'identité de façon proportionnée et répondre dans les délais légaux.
6. **Transparence :** expliquer en français simple quelles données sont utilisées, pourquoi, par qui, pendant combien de temps et comment exercer ses droits.
7. **Cookies/traceurs :** ne pas installer de traceurs non essentiels avant le consentement lorsqu'il est requis ; permettre un refus aussi simple que l'acceptation et conserver le choix.

Ne pas prétendre qu'une donnée est « anonyme » simplement parce qu'un nom a été retiré : une adresse IP, un identifiant en ligne ou des données combinées peuvent rester des données personnelles.

## 3. Utilisateurs mineurs — règle française

Pour les traitements fondés sur le consentement dans le cadre d'une offre directe de services de la société de l'information à un enfant en France :
- à partir de 15 ans, le mineur peut consentir seul dans le cadre prévu par la loi ;
- en dessous de 15 ans, le consentement doit être donné conjointement par le mineur concerné et le ou les titulaires de l'autorité parentale.

Cette règle ne signifie pas qu'un service peut automatiquement accueillir tous les âges, ni que tous les traitements reposent nécessairement sur le consentement. La base légale doit être déterminée traitement par traitement. Les conditions contractuelles et les règles d'âge des fournisseurs tiers doivent aussi être respectées.

Mesures produit à prévoir :
- informations courtes, compréhensibles et adaptées aux mineurs ;
- réglages privés par défaut et visibilité publique désactivée par défaut ;
- pas de géolocalisation précise publique, ni de collecte de téléphone obligatoire par défaut ;
- pas de publicité ciblée fondée sur le profilage à partir de données personnelles d'un utilisateur que le service sait mineur, conformément au cadre applicable ;
- mécanismes faciles pour bloquer, signaler et demander de l'aide ;
- aucun contact privé non sollicité entre adultes et mineurs ;
- pas de fonctionnalités de rencontre, de paiement, de paris ou de contenu réservé aux adultes ;
- examen parental/tuteur lorsque la loi ou les conditions du fournisseur l'exigent.

Ne pas demander une copie de pièce d'identité à tous les visiteurs comme solution improvisée de vérification d'âge. Toute vérification d'âge doit être nécessaire, proportionnée, robuste et aussi peu intrusive que possible.

## 4. Modération, signalements et sanctions — règlement sur les services numériques (DSA)

Le DSA (règlement UE 2022/2065) s'applique selon la qualification du service et les fonctions réellement proposées. Un site éditorial statique n'a pas automatiquement les mêmes obligations qu'un service d'hébergement ou une plateforme en ligne. Avant d'ouvrir des contenus utilisateurs, déterminer précisément si Zyveriq fournit un service intermédiaire, un hébergement ou une plateforme en ligne et quelles obligations en découlent.

Prévoir au minimum, avant toute fonction UGC :
- règles communautaires accessibles, compréhensibles et précisant les contenus interdits ;
- moyen simple de signaler un contenu potentiellement illicite avec son emplacement exact et une explication ;
- traitement diligent et traçable des signalements, avec examen humain des cas importants ;
- information claire de l'auteur lorsqu'un contenu ou un compte est restreint, avec motif et durée ;
- mécanisme de contestation accessible, gratuit et examiné sans arbitraire ;
- sanctions proportionnées, cohérentes, documentées et limitées dans le temps lorsque possible ;
- prévention des signalements abusifs et des sanctions automatiques injustifiées ;
- protection renforcée de la vie privée, de la sûreté et de la sécurité des mineurs lorsque les dispositions applicables aux plateformes accessibles aux mineurs s'appliquent.

Un filtre automatique peut mettre un contenu en attente ou le prioriser pour examen ; il ne doit pas décider seul d'un bannissement définitif. Un signalement n'est pas une preuve. Les décisions doivent prendre en compte le contexte, la gravité, la répétition et les éléments disponibles.

Ne pas conserver de « casier judiciaire » maison ni enregistrer des données relatives à des infractions pénales. Les données relatives aux condamnations et infractions sont soumises à un régime particulièrement strict.

## 5. Règles de bannissement et lutte contre les abus

- Un bannissement doit être fondé sur une règle publiée et une preuve conservée de façon limitée.
- Prévoir avertissement, suspension temporaire, suspension longue et exclusion définitive selon la gravité et la répétition.
- Permettre une contestation et une révision humaine.
- Ne pas bannir automatiquement toutes les personnes partageant une adresse IP : familles, écoles, bibliothèques et réseaux mobiles peuvent partager la même IP.
- Ne pas collecter IMEI, MAC ou numéros de série pour « bannir l'appareil ».
- Les signaux techniques (IP, fréquence, empreinte navigateur) doivent être minimisés, documentés, protégés et ne jamais constituer à eux seuls la preuve d'une faute.
- Les sanctions doivent expirer automatiquement lorsque leur durée est terminée ; les preuves et journaux doivent suivre une politique de conservation séparée.

## 6. Publicité, partenariats et monétisation

Avant toute publicité :
- identifier clairement les contenus sponsorisés et les partenariats ;
- ne pas utiliser de profilage publicitaire fondé sur les données personnelles d'utilisateurs mineurs lorsque l'interdiction applicable s'applique ;
- ne pas exposer de publicité trompeuse, de paris, d'alcool, de nicotine ou de produits inadaptés au public mineur ;
- documenter les fournisseurs, cookies, transferts, mesures de mesure d'audience et bases légales ;
- obtenir les validations d'un adulte responsable et respecter les conditions d'âge des plateformes publicitaires et de paiement.

## 7. Sécurité technique — règles non négociables

- Refuser par défaut toute requête non authentifiée ou non autorisée.
- Vérifier les rôles et permissions côté serveur ; ne jamais faire confiance aux valeurs envoyées par le navigateur.
- Séparer authentification, autorisation, modération et administration.
- Limiter le débit et la taille des requêtes côté serveur ; ne pas compter sur JavaScript pour protéger une API.
- Ne pas journaliser les jetons, mots de passe, liens de récupération ou contenus privés.
- Prévoir révocation des sessions, récupération de compte sûre, export et suppression de compte avant ouverture des comptes.
- Ne pas mettre en production un fournisseur d'identité tant que l'émetteur, l'audience, les clés, les URL de rappel, les secrets et les conditions du fournisseur ne sont pas configurés et testés.
- Toute migration de base doit être versionnée, testée, réversible lorsque possible et sauvegardée avant application.

## 8. Liste de blocage avant lancement communautaire

Le lancement est **bloqué** tant que les éléments suivants ne sont pas tous vérifiés :
- [ ] Qualification juridique du service et périmètre DSA documentés.
- [ ] Responsable du traitement, contact vie privée et sous-traitants identifiés.
- [ ] Registre des traitements et bases légales établis.
- [ ] Politique de confidentialité compréhensible et politique de conservation rédigées.
- [ ] Parcours des droits des utilisateurs opérationnel, y compris suppression de compte.
- [ ] Parcours de consentement parental conjoint pour les moins de 15 ans, si le traitement repose sur le consentement et relève de la règle française.
- [ ] Paramètres de confidentialité des mineurs vérifiés.
- [ ] Règles communautaires, signalement, décision motivée et contestation opérationnels.
- [ ] Modération humaine et procédure d'urgence définies.
- [ ] Tests de sécurité, abus, accès non autorisés, limitation de débit et restauration réussis.
- [ ] Contrats et conditions d'âge des fournisseurs tiers vérifiés.
- [ ] Relecture par un parent/tuteur et, si nécessaire, un juriste ou DPO avant ouverture.

## 9. Références officielles

- CNIL — Loi Informatique et Libertés, notamment article 45 : https://www.cnil.fr/fr/le-cadre-national/la-loi-informatique-et-libertes
- CNIL — Consentement et mineurs : https://www.cnil.fr/fr/les-bases-legales/consentement
- CNIL — Recommandation sur la capacité d'agir des mineurs en ligne : https://www.cnil.fr/fr/recommandation-1-encadrer-la-capacite-dagir-des-mineurs-en-ligne
- CNIL — Droits des personnes : https://www.cnil.fr/fr/passer-laction/les-droits-des-personnes-sur-leurs-donnees
- EUR-Lex — Règlement (UE) 2022/2065, règlement sur les services numériques : https://eur-lex.europa.eu/eli/reg/2022/2065/oj
- EUR-Lex — Lignes directrices de la Commission sur la protection des mineurs en ligne (2025/C 5519) : https://eur-lex.europa.eu/eli/C/2025/5519/oj

**À revérifier avant lancement :** les textes applicables, leur version consolidée, les éventuelles lignes directrices nouvelles et la qualification juridique effective de Zyveriq. Cette liste est un point de départ de conception, pas une certification.
