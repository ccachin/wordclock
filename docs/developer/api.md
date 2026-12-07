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

## Aperçu météo (3.10.0)

`GET /api/display` conserve `pixels` (141 couleurs RGB hexadécimales, 846 caractères). Pendant une fenêtre de 1 200 ms après un éclair mémorisé, la réponse peut inclure `flashId`, `flashAge` (ms) et `flashRear` (20 couleurs RGB, 120 caractères). Ces champs sont facultatifs ; l’interface utilise le pic pour limiter les éclairs manqués entre deux sondages. Le rendu n’est pas une vidéo et peut manquer des répliques. La simulation météo dans les réglages ne modifie pas la météo réelle. L’interface envoie les personnalisations via POST `/api/themes/personalize` et les réglages météo via POST `/api/weather`, après une temporisation de 650 ms pour les changements courants. Les coordonnées modifiées restent soumises à validation manuelle. Ne pas confondre confirmation HTTP et simple aperçu local.


## Météo 3.11.0-dev

`GET /api/weather` conserve les champs historiques et ajoute `show` (0/1 : informations sur l’accueil), `configured` (0/1 : localisation choisie), `place` (nom UTF-8, 120 octets maximum), `currentCode`, `currentDay` et `daily` (0 à 4 objets `{date, code, min, max}`). `min` et `max` sont exprimés en dixièmes de degré Celsius ; `date` représente minuit local sous la forme d’un timestamp Unix ajusté de l’offset, à afficher en UTC pour éviter un second décalage. Les anciens champs `code` et `day` restent ceux utilisés par l’éclairage, éventuellement prévisionnel. `valid` indique désormais la disponibilité de données météo fraîches lorsque l’affichage ou l’éclairage est actif. `daily` est vide si l’affichage n’est pas activé ou si les données sont invalides.

POST conserve les paramètres historiques et accepte les champs `show`, `configured` et `place` en complément, avec le même en-tête `X-Wordclock-Action: weather`. Les anciennes requêtes restent acceptées ; la nouvelle interface nécessite les champs ajoutés par le firmware 3.11.0-dev. Les fichiers de configuration 3.10.0 sont migrés en lecture : `show` reprend `enabled`, `configured` est déduit des coordonnées et de l’état antérieur. Si un ancien nom de lieu présent dans le navigateur correspond exactement aux coordonnées, l’interface l’enregistre une fois dans l’horloge. Un retour à un ancien firmware après sauvegarde du nouveau format peut nécessiter une reconfiguration météo.

La récupération utilise une requête bornée avec conditions actuelles et, si nécessaire, prévisions horaires et quotidiennes. Les prévisions quotidiennes peuvent être absentes en cas de réponse partielle ou de mémoire insuffisante ; les animations ne dépendent pas de leur disponibilité. Les dates et les températures sont validées avant exposition. Aucun changement du mapping LED ni du moteur d’animation.
