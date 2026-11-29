# Catalogue des fournisseurs NEXORA / Zyveriq

Ce catalogue distingue les intégrations réellement présentes des services qui nécessitent une inscription, une autorisation, un secret ou un déploiement. Aucun fournisseur externe n'est réputé connecté par la seule présence de cette fiche.

## IA et modèles
| Fournisseur | Rôle | État | Dépendance |
|---|---|---|---|
| Groq | Inférence cloud rapide | Adaptateur Python existant | Clé et quota du compte |
| Hugging Face Inference | Inférence de modèles | Adaptateur Python existant | Jeton et modèle/quota disponibles |
| FreeLLMAPI | Routeur OpenAI-compatible auto-hébergé | Adaptateur Python fusionné | Installer un serveur et configurer au moins un backend |
| Ollama | Modèles locaux | À évaluer | PC allumé, mémoire et modèle compatibles |
| OpenAI-compatible | Connecteur générique | Non implémenté comme fournisseur configurable | Endpoint HTTPS fiable, clé, modèle et contrat |

## Hébergement, données et identité
| Fournisseur | Rôle | État | Dépendance |
|---|---|---|---|
| GitHub Pages | Site statique public | Utilisé | Dépôt public et limites GitHub |
| Cloudflare Workers | API | Worker health check présent | Déploiement explicite et tests |
| Cloudflare D1 | Base SQL | Base et schéma présents | Migrations contrôlées et sauvegardes |
| Firebase Authentication | Inscription / connexion | Non connecté | Projet Firebase, configuration client, règles et validation mineurs |
| Firebase Firestore | Données applicatives | Non connecté | Projet, règles, quotas et politique de conservation |
| Supabase Auth / Postgres | Alternative identité + base | À évaluer, pas à activer en parallèle sans décision | Projet, clés et règles RLS |

## Fichiers et stockage
| Fournisseur | Rôle | État | Dépendance |
|---|---|---|---|
| Box | Documents de pilotage privés | Connecté pour le travail documentaire | Accès Box autorisé |
| Git LFS / dépôt Git | Petits fichiers versionnés | Pas adapté aux médias lourds | Quotas et visibilité publique |
| Cloudflare R2 | Stockage objet | À évaluer | Compte, bucket, coûts au-delà des quotas |
| Google Drive / OneDrive | Stockage utilisateur externe | Non connecté au site | OAuth, consentement et limites fournisseur |

## E-mail et notifications
| Fournisseur | Rôle | État | Dépendance |
|---|---|---|---|
| Cloudflare Email Routing | Routage entrant | À évaluer, pas un service d'envoi transactionnel complet | Domaine et configuration DNS |
| Resend | E-mails transactionnels | À évaluer | Compte, domaine vérifié, clé, limites et âge requis |
| Brevo | E-mails transactionnels | À évaluer | Compte, domaine, clé et conformité |
| Notifications navigateur | Notifications PWA | Non reliées à un backend | Consentement explicite et service worker |

## Recherche et veille
| Fournisseur | Rôle | État | Dépendance |
|---|---|---|---|
| RSS publics | Veille éditoriale | Connecteurs existants dans les scripts | Respect des conditions et attribution |
| YouTube RSS | Nouvelles vidéos publiques | PR dédiée déjà fusionnée selon l'historique | Identifiants de chaînes vérifiés avant production |
| Mastodon / Bluesky | Veille publique | Connecteurs existants | Respect des API et conditions |

## Décisions d'architecture
1. Garder GitHub Pages comme frontend statique tant que le budget reste nul.
2. Ne pas multiplier les bases : Cloudflare D1 est la cible actuelle du backend; Firebase/Supabase restent des alternatives non activées.
3. Ne pas stocker de mot de passe utilisateur soi-même. Utiliser un fournisseur d'identité maintenu, avec flux de récupération sécurisé.
4. Ne jamais mettre une clé secrète dans le frontend, un dépôt public, un fichier de configuration versionné ou une conversation.
5. Les fonctions communautaires et comptes de mineurs restent bloquées tant que modération, signalement, suppression/export, limitation d'abus et sauvegardes ne sont pas testés.
6. Aucun service avec facturation potentielle ne doit être activé sans vérifier les quotas gratuits, les conditions et le moyen de paiement.
7. Chaque fournisseur doit avoir un adaptateur isolé, timeout, validation de réponse, erreurs neutres, journaux sans secrets et tests simulés.

## Définition de « prêt »
Un fournisseur est « intégré » uniquement si son code est dans main et ses tests passent. Il est « connecté » uniquement après autorisation réelle et test d'intégration. Il est « en production » uniquement après déploiement vérifié.