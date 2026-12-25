# Revue prudente Zyveriq — 24 décembre 2026

## Périmètre et garde-fous
Revue du dépôt public `NovaForge-Tech-IA/observatoire-tech-ia`. Ce document ne constitue pas une homologation de sécurité ni une validation de publication. Aucun merge, déploiement volontaire, changement de secret, domaine, authentification ou migration D1 n'a été effectué. Aucun contenu privé ni donnée personnelle n'est copié ici.

## État observé de main
- Branche : `main`
- HEAD consulté : `0bc1b33e965c4abafdaa2cdc6f06c0fe9634fae4`
- Commit courant observé : publication automatique d'un article IA, datée du 23 décembre 2026 22:31:57 UTC.
- Branche non protégée : API GitHub rapporte `protected=false`, contrôles requis désactivés.
- Dépôt public, GitHub Pages activé.
- PR ouvertes : 44 au moment du listing (page API consultée, 24 décembre). Parmi celles priorisées :
  - #123 thème clair/sombre accueil, draft, head `ca411a79`
  - #121 sécurisation du jeton dashboard local, draft, head `f51819a9`
  - #122 revue du 23 décembre, draft
  - #120, #119 et PR maintenance précédentes toujours ouvertes; une pile de PR anciennes est à trier.
- PR #123 présente un état base SHA dans ses métadonnées antérieur au HEAD actuel : revalidation requise avant toute décision.

## Workflows observés
Derniers runs main listés (24 décembre, heures UTC):
- Veille publique: succès, run [51526497778](https://github.com/NovaForge-Tech-IA/observatoire-tech-ia/actions/runs/51526497778), SHA `0bc1b33e`.
- Surveillance du site: succès, run [51526204789](https://github.com/NovaForge-Tech-IA/observatoire-tech-ia/actions/runs/51526204789), SHA `0bc1b33e`.
- Nettoyage archives: succès, run [51492472379](https://github.com/NovaForge-Tech-IA/observatoire-tech-ia/actions/runs/51492472379), SHA `0bc1b33e`.
- Pages build/deployment existant: succès, run [51454021798](https://github.com/NovaForge-Tech-IA/observatoire-tech-ia/actions/runs/51454021798). Ce run a été déclenché par le workflow existant; aucune publication manuelle de ma part.
- Run sécurité PR #123 [51334570215](https://github.com/NovaForge-Tech-IA/observatoire-tech-ia/actions/runs/51334570215): job navigateur réussi; CodeQL Python et JS réussis; Gitleaks réussi; Ruff et Bandit réussis; **pip-audit échoue**.

## Finding dépendance — à traiter
Les logs du job pip-audit (run 51334570215) identifient Pillow 13.0.0 et CVE-2026-137940, trois tentatives puis exit code 1. La description de PR #123 rapporte qu'aucune version corrigée ne serait disponible à l'instant de sa rédaction. Le finding doit rester visible: ne pas supprimer/masquer l'audit, ne pas ajouter d'ignore global. Confirmer l'avis upstream et l'exposition réelle de l'application à la fonctionnalité ImageMath/TIFF avant de décider mitigation. Je n'ai pas modifié Pillow ni le pipeline.

## Autres contrôles sécurité
- Gitleaks : réussite sur le run PR #123 cité, mais ce résultat ne vaut pas audit du HEAD actuel ni examen exhaustif de l'historique.
- Bandit : réussite sur le run PR #123 cité, pas une exécution au SHA courant de main.
- CodeQL Python/JavaScript : réussite sur ce même run PR #123, pas au SHA courant.
- Dependabot : endpoint d'alertes refusé par le connecteur GitHub (HTTP 400 INVALID_ARGUMENT, URL non autorisée); nombre/sévérité des alertes non récupérés.
- Code Scanning : endpoint d'alertes également refusé (HTTP 400 INVALID_ARGUMENT); alertes détaillées non récupérées.
- Inventaire SBOM complet / audit indépendamment reproduit des dépendances : non réalisé.
- Branche main non protégée : risque de gouvernance à signaler au mainteneur; je n'ai pas changé ce réglage.

## Disponibilité site
Le workflow de surveillance indique succès le 24 décembre (run 51526204789). L'ouverture directe du site via le navigateur web a échoué avec une erreur d'accessibilité de l'outil. Donc la disponibilité est positive selon le monitoring automatisé, mais non confirmée par navigation indépendante dans cette revue.

## PR #121 — tableau de bord local
Diff consulté : formulaire d'authentification local, jeton conservé en mémoire côté navigateur, endpoints API bearer, tests de régression décrits. La PR est draft et sa description indique que CI/scanner doivent valider. Je ne la déclare pas terminée; je n'ai pas exécuté les tests localement ni vérifié l'alerte Semgrep après rescan.

## Veille publique (consultée le 24 décembre)
- CERT-FR / C4, alerte publiée 21 décembre 2026 : menaces d'environnements agentiques offensifs et recommandations de réduction de l'exposition : https://cert.cyber.gouv.fr/cti/CERTFR-2026-CTI-011/
- CERT-EU, 16 décembre 2026 : attaques IA agentiques à vitesse machine; recommande fondamentaux, limitation actifs exposés et patching/mitigation : https://cert.europa.eu/blog/close-the-doors-before-the-break
- CISA, alerte mise à jour le 15 décembre 2026 (relai indexé) sur frameworks offensifs agentiques : https://www.cisa.gov/news-events/alerts/2026/11/30/defending-against-malicious-use-agentic-offensive-frameworks
- Le Monde, 23 décembre 2026, couverture des cadres d'attaque IA agentiques et avertissement C4 : https://www.lemonde.fr/en/pixels/article/2026/12/23/ai-powered-hacking-tools-drive-surge-in-cyberattacks_6811378_13.html
- Reuters, 21 décembre 2026, Nadella sur baisse de barrière d'entrée des cyberattaques assistées IA et besoin de défense accessible : https://www.reuters.com/legal/litigation/microsofts-nadella-warns-ai-is-making-cyberattacks-easier-urges-cheaper-defences-2026-12-21/
- Tendances tech/IA générales: McKinsey Technology Trends Outlook 2026 évoque développement logiciel agentique et IA pour découverte scientifique/ingénierie : https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/the-top-trends-in-tech
- Tendances gaming du jour : aucun communiqué primaire suffisamment confirmé retenu dans cette recherche; éviter de reprendre rumeurs comme faits.

## Travail de ce cycle et validation
- Une branche dédiée de revue et un document de pilotage sont proposés via PR de brouillon.
- Ce changement est documentaire; aucun test applicatif nouveau n'est ajouté, car aucune implémentation logicielle n'a été changée. Les résultats cités gardent leur SHA et leur run pour ne pas les présenter comme des tests sur ce commit.
- Limites : endpoints Dependabot/Code Scanning inaccessibles; site non navigable via l'outil web; aucun SBOM complet; aucun scanner rerun sur le SHA courant; disponibilité observée seulement via workflow.
- Aucun secret, mot de passe, données personnelles ou contenus privés vers Box.

## Validations obligatoires avant étapes sensibles
Avant changement juridique, traitement de données de mineur, publication publique, ou activation de messages/vidéos : validation explicite d'un parent/tuteur et d'un professionnel compétent. Aucun de ces travaux n'est autorisé par cette revue.


### Complément de recherche sur CVE-2026-137940 (24 décembre, après création initiale du rapport)
Recherche web additionnelle: plusieurs bases CVE secondaires décrivent la version 13.1.0 comme seuil corrigé, tandis que GitHub Advisory Database duplicate/relay records et certains scanners/aggregators indiquent « no patched version » ou aucun fix enregistré. Les logs pip-audit du dépôt, au run 51334570215 (23 décembre), affichent la ligne Pillow 13.0.0 / CVE-2026-137940 sans fix versions. Je n'ai pas trouvé une source mainteneur primaire suffisamment concluante dans cette recherche pour déclarer une version publiée/corrigée disponible aujourd'hui. Conclusion prudente : conserver l'échec visible et vérifier directement le mainteneur Pillow + l'index PyPI avant toute bump ou exception. Des pages CVE secondaires ne suffisent pas à conclure que le paquet corrigé est disponible dans l'environnement du projet.
Sources de cette vérification additionnelle : https://security-tracker.debian.org/tracker/CVE-2026-137940 ; https://www.tenable.com/cve/CVE-2026-137940 ; https://www.greywatch.ai/early-warnings/advisories/pillow/ghsa-rr9w-vmjp-9cg9/ ; https://github.com/advisories/GHSA-fmhg-jj2c-g77v
