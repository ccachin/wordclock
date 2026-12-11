# Préparation et publication

[Retour](README.md)

La prochaine publication stable est la 3.11.1. Les deux scripts exigent `--allow-stable` pour préparer ou indexer une release stable. Ne publier qu’après validation matérielle et clarification des droits.

```bash
npm ci --prefix tools
python tools/prepare_release.py --allow-stable
python tools/validate.py
python tools/memory_report.py
```

`--web-only` prépare le paquet web seul. Les versions sont dans `include/release_version.h`. Un dossier `dist/<version>` existant n’est jamais écrasé par le préparateur. La clé privée RSA doit rester hors du dépôt et ne doit pas être envoyée à la CI. Les releases officielles vérifient la signature et les SHA-256.

Sur un checkout séparé de `gh-pages`, propre et à jour :

```bash
python tools/publish_release.py --pages <checkout> --release dist/3.11.1 --include-firmware --allow-stable
python tools/publish_release.py --pages <checkout> --verify-index
```

Retirer `--include-firmware` pour une release web seule. Vérifier l’index, puis commit et push manuels. Ne jamais réécrire les octets des releases déjà publiées. Les manifestes et artefacts sont protégés contre les conversions de fins de ligne sur Pages.

Catalogue principal : `https://ccachin.github.io/wordclock/catalog.json`. Conserver l’ancien catalogue `https://ccachin.github.io/Wordclock-2.0/catalog.json` et publier les mêmes octets de la release de migration sur les deux dépôts. Vérifier les deux distributions et la migration réelle. Le site de présentation ne doit pas écraser `catalog.json` ou `releases/`.
