# Instructions Copilot — Zyveriq

Lis d'abord `AGENTS.md`, `README.md` et `docs/ETAT_AVANCEMENT_GLOBAL.md` avant de modifier le projet.

Zyveriq est un site public tech/IA/gaming, avec PWA, contenus éditoriaux, outils locaux et une fondation Cloudflare. Le dépôt est public. Le Worker actuellement versionné ne fournit qu'un endpoint de santé en lecture seule : les tables D1 ne signifient pas que l'authentification ou les fonctions communautaires sont opérationnelles.

Règles essentielles :
- Réponds en français simple dans les résumés.
- Ne prétends jamais qu'une fonction, un test, un déploiement ou une traduction existe sans preuve.
- Ne mets jamais de secrets, mots de passe, tokens ou données personnelles dans Git.
- Travaille sur une branche et ouvre un PR ; ne pousse pas sur main, ne fusionne pas et ne déploie pas sans autorisation.
- Préserve le fonctionnement mobile, tablette, clavier et accessibilité.
- N'ajoute pas de service payant obligatoire ; indique les limites des offres gratuites.
- Ne présente pas le catalogue de langues comme une traduction complète. L'interface est actuellement traduite en 7 langues seulement.
- Pour les données linguistiques, utilise Unicode CLDR avec attribution, codes fiables, distinction pays/territoires et statuts linguistiques.
- N'active pas de comptes, chat ou communauté publique avant authentification serveur, protections des mineurs, modération, confidentialité et suppression de compte.
- Ne collecte jamais IMEI, MAC ou numéros de série matériel. L'IP ne suffit pas pour bannir.
- Exécute les tests réellement disponibles, corrige les régressions et documente les limites.
- Fractionne les grands chantiers en PR indépendants. Aucun faux bouton ou prototype ne doit être annoncé comme une fonction prête.

La définition complète du travail, les limites connues, la sécurité et les critères de livraison figurent dans `AGENTS.md`.