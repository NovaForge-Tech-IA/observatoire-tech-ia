# Revue prudente Zyveriq — 19 décembre 2026

## Périmètre et garde-fous
Revue en lecture seule de l'état public GitHub et sources publiques. Aucun merge, déploiement, migration D1, secret, domaine ou réglage d'authentification modifié. Pas de transfert de contenu privé ou donnée personnelle.

## État de main
- Branche par défaut: main
- HEAD observé: `295871f52d08b8b21e15810f320c2892ed2f74c7` (19 décembre 02:25:22 UTC)
- Message: « Nettoyer les archives documentaires de plus de 30 jours » (bot GitHub Actions).
- Branche main déclarée non protégée (`protected=false`, protection enabled=false). Risque de gouvernance à prioriser: instaurer protections et checks obligatoires seulement après approbation parent/tuteur et validation compétente; aucun réglage n'a été changé.
- Une seule PR ouverte visible par API: #115, brouillon revue du 18 décembre, base main. Elle contient une référence merge_commit_sha renseignée mais merged_at=null, merged=false (à confirmer en détail, ne pas interpréter le champ isolé comme fusion).
- #115 reste ouverte en brouillon. Une nouvelle PR de ce cycle est créée séparément, sans fusion.

## Workflows récents (main, HEAD 295871f5)
- Veille publique: run 50449053377, succès, 19 déc. 05:30 UTC.
- Surveillance site en production: run 50448966415, succès, 19 déc. 05:29 UTC; étape « vérifier site publié et médias » passée.
- GitHub Pages build/deployment: run 50431498630, succès, 19 déc. 02:28 UTC.
- Nettoyage archives: run 50431403672, succès.
- Un échec antérieur de nettoyage run 50376635605 (18 déc. 19:57 UTC) est observé; run plus récent de même workflow réussi. Causes/logs détaillés non récupérés durant ce cycle.
- CI tests et analyse sécurité les plus récents retrouvés par API: runs du 18 déc. sur branche audit/PR #115, tous succès (50246643157 tests, 50246643163 analyse avancée). Main avait également des succès 17 déc. (50119668899 et 50119668972), mais ceux-ci ne portent pas le HEAD actuel du 19 déc. Il faut relancer les contrôles CI sur HEAD exact avant toute conclusion de sécurité pour main.

## Cyber / dépendances
- Run analyse avancée du 18 déc. déclaré success, et ancien run détail (17 déc.) a inclus Ruff/Bandit, Gitleaks, CodeQL JS/Python et pip-audit avec étapes vertes.
- Aucune lecture des alertes Dependabot ni Code Scanning: endpoints refusés par connecteur (400, endpoint non autorisé). Donc nombre et sévérité d'alertes restent inconnus; ne pas annoncer « zéro vulnérabilité ».
- Audit direct des versions de dépendances au HEAD actuel non exécuté dans ce runtime; pip-audit signalé vert sur CI antérieure, pas preuve fraîche pour ce SHA.
- Gitleaks passé sur run antérieur; aucune analyse de secrets ni accès aux secrets eux-mêmes effectué ici.

## Disponibilité
Le workflow de smoke-test production (run 50448966415) est vert et vérifie le site publié et les médias. L'ouverture de l'URL du site via outil web direct a échoué (internal error), donc cette revue s'appuie sur le contrôle automatisé GitHub, non sur une navigation manuelle indépendante.

## Tendances publiques, sources datées
- ANSSI, actualité du 18 déc. 2026: recommandations transitoires RSA >=3072 bits et ECC >=384 bits, avec accélération de la transition post-quantique. Source: https://cyber.gouv.fr/actualites/ et https://www.lemondeinformatique.fr/cybersecurite-conformite/face-aux-progres-de-l-ia-l-anssi-recommande-de-renforcer-la-cryptographie-rsa-et-ecc
- Reuters, 15 déc. 2026: projet français d'élargissement des obligations cyber à davantage d'organisations; suivre le statut législatif, ne pas traiter le vote comme définitivement promulgué. https://www.reuters.com/legal/litigation/french-lawmakers-pass-bill-expanding-cybersecurity-obligations-2026-12-15/
- Gaming/tech: Numerama recense nouveautés consoles et jeux, et l'actualité Mistral 5 (17 déc.); pistes éditoriales seulement, à corroborer par annonces primaires. https://www.numerama.com/?mode=syndic_news
- INESIA/SGDSN a publié des premiers rapports d'évaluation sécurité IA le 7 déc. 2026: https://www.sgdsn.gouv.fr/files/files/Publications/20261204_CP%20INESIA_ENG.pdf

## Limites et suites prudentes
1. Obtenir accès autorisé aux alertes Dependabot/Code Scanning et examiner leurs états.
2. Relancer tests + analyse avancée sur le HEAD actuel (295871f5), puis suivre jobs et logs si échec.
3. Examiner l'échec nettoyage archives run 50376635605.
4. Considérer protections de main comme risque prioritaire; toute modification de settings requiert validation préalable parent/tuteur et professionnel compétent.
5. Avant tout sujet juridique, données de mineurs, publication publique, ou activation messages/vidéos: validation explicite parent/tuteur et professionnel compétent.
6. PR brouillon seulement; aucune fonctionnalité applicative n'est déclarée implémentée/terminée par cette revue.
