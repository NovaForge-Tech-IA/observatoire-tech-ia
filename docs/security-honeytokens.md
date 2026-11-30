# ZYVERIQ — Sécurité renforcée et honeytokens

## Routes leurres du Worker

Les chemins suivants répondent toujours par HTTP 403 et ne servent jamais de fichier :
- `/api/admin/export-keys`
- `/backup.sql`
- `/.env`
- `/.git/config`
- `/wp-config.php`
- `/admin/.env`

Le Worker écrit un événement `security_alert` dans D1 (`audit_events`) avec :
- le chemin (`pathname` uniquement, sans query string) ;
- une empreinte HMAC-SHA-256 calculée à partir de `CF-Connecting-IP` ;
- un horodatage UTC.

Aucune adresse IP brute n'est enregistrée. Le journal reste silencieux côté réponse HTTP. Une même empreinte HMAC sur un même chemin est limitée à une écriture par minute pour réduire le risque d'épuisement de D1.
Si `FEEDBACK_HASH_SECRET` est absent, l'accès reste bloqué mais l'événement ne peut pas être corrélé et n'est donc pas écrit.

## En-têtes et CSP

Le Worker ajoute sur toutes ses réponses :
- `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`

Les pages HTML reçoivent une CSP par balise meta et `referrer=no-referrer`. La politique autorise les scripts locaux et les scripts inline existants, mais bloque les scripts externes. L'autorisation des scripts inline est un compromis de compatibilité : pour passer à une CSP plus stricte, il faudra déplacer les scripts inline vers des fichiers locaux ou utiliser des nonces/hachages.

**Limite GitHub Pages :** GitHub Pages ne permet pas de définir les en-têtes HTTP personnalisés `X-Frame-Options` et `X-Content-Type-Options` à partir d'un fichier HTML. Les balises meta ne peuvent pas remplacer ces deux en-têtes. Ils ne seront garantis pour les pages que si elles sont servies par un hébergeur/proxy qui contrôle les réponses HTTP. Le Worker API, lui, les émet déjà.

## Documents leurres ForgeKit

Exécuter depuis la racine :
```bash
python forgekit/generate_decoys.py
```

Deux fichiers sont générés dans `forgekit/generated_decoys/`. Tous les contenus sont fictifs, chaque ligne porte le marqueur de leurre et les valeurs de démonstration utilisent des domaines réservés `example.invalid`. Aucun vrai secret n'est créé.

Pour générer dans un dossier de test/Box :
```bash
python forgekit/generate_decoys.py /chemin/vers/dossier-de-test
```

ForgeKit signale le marqueur comme un honeytoken volontairement détecté. Ces documents doivent rester dans un espace de test privé et ne jamais être utilisés comme configuration réelle.

## Activation contrôlée

1. Vérifier la migration `0004_security_honeytokens.sql` dans l'environnement D1 local.
2. Sauvegarder D1 avant toute migration distante.
3. Appliquer la migration 0004 sur D1 distant.
4. Vérifier que le secret Worker `FEEDBACK_HASH_SECRET` est défini sans jamais l'afficher.
5. Exécuter les tests Worker et ForgeKit dans GitHub Actions.
6. Déployer le Worker uniquement après validation humaine.
7. Tester une route leurre et vérifier qu'une seule ligne `security_alert` est ajoutée, sans adresse IP brute.

Aucun déploiement ni changement D1 distant n'est effectué par cette branche.
