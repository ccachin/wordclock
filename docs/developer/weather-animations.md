# Animations météo — 3.10.0 en préparation

[Retour](README.md)

Moteur `WeatherAnimation::Engine` dans `include/weather_animation.h`. Les coordonnées normalisées 0–100 suivent la vue arrière : indices arrière 0–4 bas, 5–9 droite, 10–14 haut, 15–19 gauche (repères PCB 122–141). La pluie et la neige utilisent quatre particules confinées aux colonnes latérales. Les périodes de base sont 1 600 et 4 800 ms ; les nuages combinent des bandes de périodes 26 et 37 s. L’orage Natural Lightning V4 utilise une ou deux décharges, avec réplique irrégulière dans environ 30 % des événements et délai de 5 à 25 s entre événements. La façade ne modifie que les lettres actives, avec une amplitude bornée. Brouillard et nuit dégagée restent historiques.

## Diagnostic USB

`d1_weather_anim_diag` uniquement : `U` soleil, `C` nuages, `R` pluie, `L` orage, `!` éclair, `S` neige, `F` brouillard, `N` nuit, `Q` retour à la météo normale. `?` aide. Les sélections sont en RAM. Le mode historique `d1_weather_diag` reste réservé au diagnostic réseau.

## Aperçu

Le navigateur affiche les couleurs réelles des 141 LED via `/api/display` et un pic d’éclair optionnel. Les 20 LED arrière sont représentées séparément. Le site public, indépendant, simule les mouvements à titre illustratif. Voir [API](api.md) et [tests](testing.md).

## Réglages et persistance

Le mode météo est une surcouche du thème ; sa désactivation restitue le rendu habituel sous réserve des priorités. Les données valides sont conservées lors des ajustements de réglages sans changement de localisation. La simulation locale JavaScript utilise les palettes et des mouvements indicatifs, distincts du flux réel de `/api/display`. Les halos de ces deux aperçus utilisent des sources individuelles à diffusion progressive. Les réglages courants sont envoyés après 650 ms d’inactivité ; les coordonnées modifiées nécessitent une validation explicite.

## État

Animations validées par le propriétaire sur le firmware de diagnostic ; build normal et qualification de release encore à réaliser. Éviter les flashs pour les personnes photosensibles.
