# FreeLLMAPI — fournisseur IA optionnel

Zyveriq peut utiliser une instance FreeLLMAPI auto-hébergée comme fournisseur compatible OpenAI. L'adaptateur Python est facultatif et ne remplace pas Groq/Hugging Face.

## Configuration locale

Variables d'environnement :
- `AI_PROVIDER_ORDER=freellmapi,groq,huggingface` (ordre de secours explicite)
- `FREELLMAPI_BASE_URL=http://127.0.0.1:3001/v1` (défaut local)
- `FREELLMAPI_API_KEY` : clé unifiée créée dans le tableau de bord de TON instance locale
- `FREELLMAPI_MODEL=auto` ou un identifiant présent dans le catalogue de ton instance

Le serveur doit être installé et démarré localement avant d'utiliser cet adaptateur. L'URL par défaut écoute uniquement l'ordinateur local. Si un serveur distant est choisi, utiliser HTTPS et protéger l'accès ; ne jamais exposer le port du routeur directement sur Internet sans authentification et filtrage.

Ne jamais mettre la clé dans GitHub, un fichier suivi par Git, un article, un journal ou une conversation. Pour GitHub Actions, ne configurer cette intégration que si un serveur joignable et sécurisé existe réellement ; un serveur local sur le PC éteint n'est pas accessible depuis GitHub Actions.

## Comportement

- Requête `POST /v1/chat/completions`, format OpenAI compatible.
- Le modèle par défaut est `auto`.
- Les erreurs réseau/quota sont traitées comme une indisponibilité du fournisseur afin de laisser les fournisseurs suivants de `AI_PROVIDER_ORDER` essayer.
- Le contenu des prompts et les clés ne sont pas ajoutés aux journaux par l'adaptateur.
- Cette intégration ne crée aucun compte FreeLLMAPI et n'ajoute aucune clé de fournisseur.

## Limites et coûts

FreeLLMAPI est un routeur auto-hébergé, pas un fournisseur de modèles ni une garantie de tokens gratuits. Il faut configurer séparément les fournisseurs et respecter leurs quotas, conditions et limites. Les performances et disponibilités varient ; ne pas l'utiliser comme backend de production garanti. Vérifier la licence, la documentation et les conditions du dépôt retenu avant toute installation ou mise à jour.

Projet consulté : https://github.com/valorisa/FreeLLMAPI
Documentation de référence du routeur : https://github.com/Pendia/FreeLLMAPI

Aucun serveur FreeLLMAPI n'a été installé ou démarré par cette modification. Aucun secret n'a été ajouté au dépôt.
