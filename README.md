# Wordclock

**L'heure en toutes lettres. Une ambiance lumineuse qui vous ressemble.**

![Illustration de la Wordclock affichant trois heures et quart, avec halo arrière](docs/assets/wordclock.svg)

> **Version de référence : 3.11.2.** Mise à jour des horloges existantes ; installation usine sur carte vierge non qualifiée.

Wordclock est une horloge connectée qui affiche l'heure en français à l'aide d'une matrice de LED. Un éclairage arrière indépendant crée un halo personnalisable. L'interface web locale permet de piloter l'horloge depuis un téléphone ou un ordinateur, sans installer d'application dédiée.

## Découvrir et utiliser

| Documentation | Contenu |
|---|---|
| [Démarrage rapide](docs/quick-start.md) | Connexion, heure et premier thème |
| [Mode d'emploi](docs/user-guide.md) | Toutes les commandes usuelles |
| [Dépannage](docs/troubleshooting.md) | Réseau, affichage, heure et mises à jour |
| [Matériel et développement](docs/hardware.md) | LED, architecture et compilation |
| [Mises à jour](docs/updates.md) | Installation, publication et récupération |
| [Notes de version](CHANGELOG.md) | Historique des modifications |

## Fonctionnalités

- Heure en français, par pas de cinq minutes, complétée par quatre étoiles.
- Éclairage avant et arrière : couleurs, intensité et animations indépendantes.
- 14 ambiances intégrées personnalisables, aperçus animés et transitions.
- Aperçu de l'affichage réellement rendu par l'horloge.
- Mode nuit préservant l’ambiance active, avec fondu de 5 secondes, animations des mots et programmations horaires ou calendaires.
- Ambiance météo facultative à partir des données Open-Meteo ; animations immersives, aperçu temps réel et simulation locale animée depuis la 3.10.0.
- Recherche météo automatique par localité ou code postal, localisation partagée entre appareils et prévisions sur quatre jours à l’accueil. Affichage indépendant de l’ambiance lumineuse.
- Personnalisation des thèmes avec application et sauvegarde automatiques, restauration des paramètres d’origine.
- Synchronisation Internet de l'heure, réglage manuel et accès Wi-Fi direct hors ligne avec accueil guidé.
- Icônes de connexion sur la façade et portail Wi-Fi isolé ; interface sombre par défaut.
- Distribution séparée du firmware signé et de l'interface web, restauration de l'interface précédente.

![Organisation des commandes de l'interface](docs/assets/navigation.svg)

## Architecture

![Architecture logique de Wordclock](docs/assets/architecture.svg)

| Élément | Configuration |
|---|---|
| Microcontrôleur | Wemos D1 R1 / ESP8266 (PlatformIO `d1`) |
| Façade | 11 × 11 LED WS2812, dont 4 indicateurs de minutes |
| Arrière | 20 LED WS2812 |
| Logiciel | Arduino, FastLED, WiFiManager, ArduinoJson |
| Stockage | LittleFS |
| Accès local | `http://wordclock.local` ou adresse IP |

## Développement

Installer Git, Python et PlatformIO (CLI ou extension VS Code), puis :

```bash
git clone -b develop https://github.com/ccachin/wordclock.git
cd wordclock
pio run -e d1
```

Pour le téléversement USB, la préparation de LittleFS et les mises à jour, consulter le [guide technique](docs/hardware.md) et les [instructions de publication](docs/updates.md). Ne pas écraser le stockage d'un appareil configuré sans sauvegarde.

## Sécurité et limites

L'interface est prévue pour un réseau local de confiance ; ne pas exposer ses ports sur Internet. Les mises à jour officielles signées compatibles ne nécessitent plus de mot de passe administrateur depuis la 3.8.0 ; la maintenance manuelle et le retour au slot web précédent restent protégés. Sans RTC, une coupure électrique suivie d'un démarrage hors ligne nécessite une nouvelle synchronisation de l'heure. Le mode météo transmet les coordonnées à Open-Meteo via HTTP non chiffré.

## Historique et contribution

Wordclock reprend le projet collaboratif [fablabs-ch/wordclock](https://github.com/fablabs-ch/wordclock), lui-même adapté de la Word Clock de Javelin. La génération 2.0 a simplifié la fabrication et l’assemblage ; la génération 3.0 renouvelle le logiciel embarqué et l’interface. Voir [provenance et licences](NOTICE.md).

[Documentation développeur](docs/developer/README.md) · [Contribuer](CONTRIBUTING.md).

Consulter [CHANGELOG.md](CHANGELOG.md) et les [issues GitHub](https://github.com/ccachin/wordclock/issues). Pour signaler un problème, préciser les versions du firmware et de l'interface, les étapes de reproduction et, si possible, un diagnostic système sans données sensibles.

*Les illustrations de cette documentation sont des schémas vectoriels, pas des photographies ni des captures d'écran.*
