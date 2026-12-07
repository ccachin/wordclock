# Compilation locale

[Retour](README.md)

Installer Git, Python 3, PlatformIO, Node.js et un compilateur C++ hôte (g++ ou clang++). Depuis la racine :

```bash
python -m pip install platformio cryptography
npm ci --prefix tools
pio run -e d1
```

Les versions du framework et des bibliothèques sont fixées dans `platformio.ini`. Le build standard n’a pas besoin de clé privée de signature. La compilation ne crée pas de publication officielle. Les environnements de migration/diagnostic sont privés et ne doivent pas être distribués.

Pour un appareil de développement, vérifier le port USB puis `pio run -e d1 -t upload` ; moniteur `pio device monitor -b 115200`. Ne pas utiliser `uploadfs` sur une horloge en service. Voir [matériel](../hardware.md) et [publication](release-process.md).

Pour les nouveaux effets météo, utiliser `pio run -e d1_weather_anim_diag -t upload` puis `pio device monitor --port COM10 --baud 115200 --echo` (adapter le port). Ce diagnostic conserve la récupération météo normale, contrairement à `d1_weather_diag`. Ne jamais publier ces binaires. Voir [animations météo](weather-animations.md).

### Dépendances des outils web

Les fichiers `tools/package.json` et `tools/package-lock.json` sont déjà versionnés. Dans chaque nouveau clone ou worktree, exécuter `npm ci --prefix tools` depuis la racine. Ne pas copier ni versionner `node_modules`. La préparation d’une release vérifie désormais les versions Node.js de ces dépendances avant la compilation.
