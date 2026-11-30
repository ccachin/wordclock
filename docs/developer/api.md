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

## Aperçu météo (3.10.0 en préparation)

`GET /api/display` conserve `pixels` (141 couleurs RGB hexadécimales, 846 caractères). Pendant une fenêtre de 1 200 ms après un éclair mémorisé, la réponse peut inclure `flashId`, `flashAge` (ms) et `flashRear` (20 couleurs RGB, 120 caractères). Ces champs sont facultatifs ; l’interface utilise le pic pour limiter les éclairs manqués entre deux sondages. Le rendu n’est pas une vidéo et peut manquer des répliques. La simulation météo dans les réglages ne modifie pas la météo réelle. L’interface envoie les personnalisations via POST `/api/themes/personalize` et les réglages météo via POST `/api/weather`, après une temporisation de 650 ms pour les changements courants. Les coordonnées modifiées restent soumises à validation manuelle. Ne pas confondre confirmation HTTP et simple aperçu local.
