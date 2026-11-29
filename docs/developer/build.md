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
