# Préparation et publication

[Retour](README.md)

La distribution officielle actuelle reste en développement. `tools/prepare_release.py` et `tools/publish_release.py` refusent encore les publications stables. Ne pas contourner ces protections sans décision explicite et validation du changement de canal/version.

```bash
python tools/prepare_release.py
python tools/validate.py
python tools/memory_report.py
```

`--web-only` prépare le paquet web seul. Les versions sont dans `include/release_version.h`. Un dossier `dist/<version>` existant n’est jamais écrasé par le préparateur. La clé privée RSA doit rester hors du dépôt et ne doit pas être envoyée à la CI. Les releases officielles vérifient la signature et les SHA-256.

Sur un checkout séparé de `gh-pages`, propre et à jour :

```bash
python tools/publish_release.py --pages <checkout> --release dist/3.8.3-dev --include-firmware
python tools/publish_release.py --pages <checkout> --verify-index
```

Retirer `--include-firmware` pour une release web seule. Vérifier l’index, puis commit et push manuels. Ne jamais réécrire les octets des releases déjà publiées. Les manifestes et artefacts sont protégés contre les conversions de fins de ligne sur Pages.

Catalogue actuel : `https://ccachin.github.io/Wordclock-2.0/catalog.json`. Le conserver accessible ; le renommage et la migration des URL constituent une opération séparée, à valider depuis une horloge existante. Le site de présentation ne doit pas écraser `catalog.json` ou `releases/`.
