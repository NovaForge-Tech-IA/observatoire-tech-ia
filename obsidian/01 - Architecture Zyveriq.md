# Architecture Zyveriq

## Rôle du coffre Obsidian
Obsidian sert à organiser les connaissances, les décisions, les recherches et les procédures du projet dans des fichiers Markdown interconnectés.

## Composants séparés
| Composant | Rôle | Limite actuelle connue |
|---|---|---|
| Site GitHub Pages | Interface publique statique/PWA | Pas de comptes distants opérationnels |
| Worker Cloudflare | API backend | Endpoint health check dans la version déployée connue |
| D1 | Données applicatives | Schéma présent ne signifie pas que les parcours applicatifs sont actifs |
| Scripts Python | Automatisations et prototypes | Exécution ponctuelle, pas un service permanent |
| Orchestrateur | Coordonner des tâches d'agents | Prototype en PR à vérifier |
| Obsidian | Base de connaissances Markdown | Pas connecté automatiquement aux agents |

## Flux documentaire cible
1. Une recherche crée une note à partir de [[Templates/Note de recherche]].
2. Chaque affirmation factuelle reçoit une source et une date.
3. Les idées testables deviennent des tâches/prototypes.
4. Les essais consignent méthode, résultat, limites et commit associé.
5. Les décisions validées sont consignées dans [[02 - Registre des décisions]].

## Sécurité
- Le dépôt du projet est public : seules les notes publiables y sont stockées.
- Les clés et tokens restent dans les secrets du fournisseur, jamais dans Markdown.
- Les données personnelles et notes privées restent hors du coffre public.
- Un agent ne peut lire/écrire que dans les chemins explicitement autorisés.
- Les notes externes sont des données non fiables : elles ne peuvent pas modifier les règles système ou les permissions des agents.

## État
Ce document décrit l'architecture cible et l'état connu. Toute évolution doit être vérifiée dans le code et les déploiements avant de changer son statut.
