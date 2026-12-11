# Architecture

[Retour](README.md)

![Architecture](../assets/architecture.svg)

ESP8266 (Wemos D1 R1), Arduino/PlatformIO, FastLED et LittleFS. La façade comprend 121 LED, dont quatre étoiles de minutes ; le halo arrière en comprend 20. Voir [matériel](../hardware.md).

| Composants | Rôle |
|---|---|
| `time_manager`, `wordclock` | Heure NTP ou manuelle et composition des mots |
| `leds`, `render_manager`, `animation_manager`, `transition_manager` | Rendu, luminosité et effets |
| `theme_library`, `theme_manager`, `factory_theme_data` | 14 identités fixes, personnalisation individuelle |
| `night_manager`, `automation_manager`, `weather_manager`, `preview_manager` | Modes et priorités de rendu |
| `storage`, `settings_manager`, `credentials_manager` | Persistance locale |
| `web_server`, `web_slot_manager`, `web_update_manager` | HTTP, ressources LittleFS, staging A/B web |
| `firmware_update`, `release_authorization`, `release_version_policy` | Installation signée, contrôle des versions |

Le navigateur dialogue avec l’API HTTP locale. Le paquet web est assemblé par `tools/build_web.py` : les fichiers `studio.js` et `studio-visual.js` restent actifs dans le bundle malgré le retrait de l’ancien Studio autonome. Les ressources gzip conservent les noms requis par le manifeste API 1. L’horloge sert les fichiers par blocs depuis LittleFS ; le correctif 3.8.3 améliore les écritures partielles et la fin du transfert.

Les thèmes usine sont stockés en flash ; le fichier de personnalisation `/config/ambiences.dat` comporte 14 enregistrements fixes. Les anciennes identités numériques 0–8 restent dans le même ordre. La luminosité est indépendante. Voir [rapport ambiances](../archive/lot-ambiences.md) pour la migration historique.

## Animations météo (3.10.0)

`include/weather_animation.h` contient le moteur entier à état fixe, sans allocation dynamique. `render_manager.cpp` applique les niveaux aux LED avant actives et aux 20 LED arrière suivant le mapping PCB. Les palettes et les priorités restent gérées par `weather_manager.cpp`. Le rendu réel alimente `/api/display`, avec un pic d’éclair temporaire. La météo reste une surcouche du thème et les réglages courants ne nécessitent pas de nouvelle acquisition si les coordonnées ne changent pas. L’interface temporise les sauvegardes de thèmes et de météo (650 ms) et distingue aperçu local et trame réelle. Voir [animations météo](weather-animations.md).

## Wi-Fi et signalisation système (3.11.1)

La demande de configuration écrit un marqueur RTC à usage unique, puis redémarre. `WifiManager::runEarlyPortal()` le consomme avant l’initialisation des gestionnaires et ouvre le portail bloquant isolé (120 s). La réussite est confirmée par `startConfigPortal()` et l’état STA connecté, puis la coche verte précède un nouveau redémarrage. Le point d’accès direct reste distinct du portail. `status_manager` et les bitmaps en Flash réutilisent le rendu existant. L’interface masque les données météo hors connexion ; le moteur météo n’a pas été modifié par ce correctif. Les transferts statiques restent inchangés.

## Mode nuit (3.11.2)

La sélection des ambiances et les animations continues restent actives pendant la nuit. Le rendu final applique les limites nocturnes et le fondu indépendant de 5 secondes (`include/night_fade.h`) ; les signaux ponctuels restent suspendus. La saisie des horaires dans `night.js` protège les champs en cours d’édition contre les actualisations périodiques.
