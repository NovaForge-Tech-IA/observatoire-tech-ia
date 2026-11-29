# Noyau d'orchestration Zyveriq — prototype local

## Ce qui fonctionne dans cette version

`zyveriq_orchestrator.py` fournit un routeur Python déterministe avec trois tâches autorisées :
- `research_brief` : structure une question et des références HTTPS fournies, puis crée une liste de vérifications ;
- `lesson_outline` : prépare un plan de cours inspiré du besoin pédagogique d'OpenMAIC ;
- `quality_check` : effectue quelques contrôles préliminaires sur un texte.

Le routeur refuse les types de tâches inconnus, les payloads mal formés, les URL non HTTPS et les URL contenant des identifiants. Il n'exécute aucune commande shell, n'accède à aucun compte et n'appelle aucun modèle.

## Ce qui ne fonctionne pas encore

- Ce n'est pas encore un connecteur MCP, Claude Code, OpenClaude ou OpenMAIC.
- Aucun des cinq dépôts externes n'est téléchargé ni exécuté.
- Le brief de recherche ne télécharge pas les pages : il ne certifie donc pas la véracité des sources.
- Le plan de cours n'est pas un cours interactif complet.
- Il n'y a pas d'interface utilisateur ni de stockage de tâches persistant.
- Aucun agent ne peut modifier, fusionner ou déployer du code.

## Utilisation

```python
from zyveriq_orchestrator import dispatch_task

result = dispatch_task({
    "type": "research_brief",
    "payload": {
        "question": "Comparer deux nouveautés technologiques",
        "sources": [
            {"url": "https://example.org/article", "title": "Article public"}
        ]
    }
})
print(result)
```

Lancer les tests :
```bash
python -m unittest tests.test_zyveriq_orchestrator -v
```

## Étape suivante

Créer des adaptateurs distincts pour les interfaces documentées des outils retenus, après audit de leurs versions, licences, permissions et exigences. Toute exécution de code externe doit rester dans un environnement isolé et exiger une validation humaine.
