# API HTTP locale (API web 1)

[Retour](README.md)

Référence synthétique, non exhaustive. Le contrat exact est dans `src/web_server.cpp` et `data/www/`. Utiliser une origine HTTP locale de confiance. Ne pas exposer le service sur Internet.

| GET | Données |
|---|---|
| `/api/status`, `/api/theme` | État et thème sélectionné |
| `/api/themes?version=3` | Catalogue et personnalisations |
| `/api/device`, `/api/appearance` | Nom, fuseau, apparence |
| `/api/night`, `/api/transitions`, `/api/animations` | Modes et paramètres d’effets |
| `/api/display` | Trame RGB réelle et état du rendu |
| `/api/weather` | Coordonnées, état, âge et données météo |
| `/api/automations` | Règles horaires/calendaires encodées |
| `/api/clock`, `/api/wifi` | Heure et réseau |
| `/api/system` | Versions, mémoire, uptime, reset, slot et stockage |

Les routes POST de configuration, notamment `/api/themes/personalize`, sont utilisées par l’interface. Ne pas supposer que toutes acceptent le même format ; consulter les gestionnaires. Les API de l’ancien catalogue custom sont retirées. Les opérations de maintenance et d’installation utilisent des contrôles distincts (mot de passe ou capacités de session). Voir [sécurité](security.md) et [protocole officiel](../archive/lot-official-updates.md).
