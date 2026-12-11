# Installation usine — Wordclock 3 (ESP8266)

**Statut 3.11.1 : test sur carte vierge reporté ; ne pas publier l’installateur.**

Cette procédure est distincte des mises à jour signées OTA. Elle efface les données de la carte. Ne pas l'utiliser pour une simple mise à jour. Cible unique : Wemos D1 R1, ESP8266, flash 4 Mio.

## Construire

Depuis le dépôt firmware, avec le BIN et l'ELF issus de la préparation de la release signée (ils doivent rester dans `.pio/build/d1`) :

```powershell
pio run -e d1 -t buildfs
python tools/test_factory_image.py
python tools/prepare_factory.py --release dist/3.10.0
```

La première commande installe notamment mklittlefs si nécessaire. Son image brute n'est pas utilisée. Le générateur vérifie la release officielle, compare le BIN de compilation au BIN signé, lit les symboles LittleFS de l'ELF, puis construit et décompresse pour contrôle une image LittleFS ne contenant que `/www` (assets de la release et manifeste). Il assemble l'image à l'offset 0, sans lire la flash d'une horloge. Les espaces intermédiaires sont remplis de 0xFF. Aucun secret ni réglage individuel n'est ajouté. Les signatures OTA originales restent inchangées ; le SHA-256 usine est un contrôle d'intégrité, pas une signature de l'image complète.

## Tester avant publication

Utiliser une carte de réserve, débranchée de l'alimentation externe et des LED si nécessaire. Fermer le moniteur série. Pour les cartes sans auto-reset, maintenir GPIO0 à GND pendant le reset de démarrage en mode flash, puis relâcher et redémarrer après programmation. Ne pas utiliser une horloge contenant des données à conserver.

Copier les quatre fichiers de `dist/factory/3.10.0/` vers `installer/3.10.0/` du checkout Pages (local uniquement). Servir Pages sur `localhost` (`python -m http.server 8000`) et ouvrir `/installer/` avec Chrome ou Edge. Confirmer l'effacement. Programmer, redémarrer normalement, vérifier LittleFS monté, slot A, portail de configuration, Wi-Fi, mot de passe admin, heure et affichage, versions firmware/web 3.10.0. Vérifier également la conservation des réglages après un redémarrage. Si une carte précédemment configurée est utilisée pour un test de restauration, vérifier que ses anciens identifiants sont absents.

Après validation matérielle seulement, ajouter les fichiers au dépôt Pages et publier manuellement. Ne pas modifier `catalog.json` ni les releases OTA existantes. Pour chaque version future, créer un nouveau répertoire versionné et mettre à jour le lien de l'installateur après validation.
