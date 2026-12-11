# Tests et qualification

[Retour](README.md)

Tests sans appareil ni clé officielle :

```bash
npm ci --prefix tools
python -m pip install cryptography
python tools/validate.py --source-only
pio run -e d1
```

GitHub Actions lance ces contrôles sans signer ni publier. Les tests C++ nécessitent g++ ou clang++ ; les tests JS nécessitent Node. En mode source seul, leur absence est une erreur. Les tests RSA génèrent une clé temporaire distincte de la clé officielle.

Pour une release signée déjà construite : `python tools/validate.py --release dist/3.8.3-dev`. Pour l’appareil correspondant : `python tools/validate.py --release dist/3.8.3-dev --host http://wordclock.local --repeat 50 --require-weather` (météo activée et valide). Le test exerce quatre chargements web simultanés et les API, sans modifier les réglages. Ne pas confondre minimum échantillonné et minimum absolu.

Référence 3.8.3-dev : 50/50 cycles sans météo et 50/50 avec météo. Le propriétaire rapporte aussi une nuit de fonctionnement suivie de tests concluants. La campagne instrumentée de 24 h n’a pas été effectuée. L’exception antérieure et les interruptions physiques restent des limites non résolues. Les scripts de sessions, interruptions et tests négatifs doivent être examinés avant utilisation sur appareil ; certains requièrent une image signée et/ou le mot de passe et modifient l’état de staging. Ne pas lancer automatiquement en CI.

## Animations météo (3.10.0)

Depuis la racine, compiler le test hôte avec `g++ -std=c++17 -Iinclude test/weather_animation_native/test.cpp -o weather_test`, puis exécuter le binaire. Lancer aussi `node tools/test_display_preview.cjs`. Vérifier `pio run -e d1` et `pio run -e d1_weather_anim_diag`. Le propriétaire a validé le rendu expérimental ; la qualification du firmware normal, des mises à jour signées et de la stabilité prolongée reste à faire.

## Régression interface 3.10.0

- Activer puis désactiver la météo : vérifier le retour au thème habituel hors modes prioritaires.
- Tester les sept simulations locales, la zone et le mélange à 0 et 100 %.
- Modifier un thème, attendre la confirmation, recharger puis restaurer les paramètres par défaut.
- Vérifier que la modification des coordonnées exige une sauvegarde manuelle.
- Vérifier les halos diffus de l’accueil et de la simulation, et l’absence de changement des vignettes de thèmes.
- Confirmer le comportement après redémarrage et sur le firmware normal `d1` avant publication.


## Expérience météo (3.11.0)

- `node tools/test_weather_ui.cjs` : recherche différée, enregistrement automatique, données actuelles distinctes de la prévision d’éclairage, quatre jours, commandes indépendantes, erreurs de sauvegarde.
- `test/weather_native/test.cpp` : dates locales, températures, validation des codes et expiration.
- Sur ESP8266 : compiler `d1`, installer firmware et interface ensemble, conserver les réglages existants ; vérifier la météo après sélection d’un nouveau lieu, après redémarrage et depuis un autre navigateur. Vérifier les quatre combinaisons affichage/éclairage et les prévisions horaires, ainsi que la mémoire libre avec `api/system` et les diagnostics série. Mesurer la stabilité avant publication.
- En cas de distribution commerciale, vérifier les conditions d’accès au service météo avant de publier la version destinée aux clients (le service gratuit Open-Meteo est réservé à l’usage non commercial).

## Qualification 3.11.1

RC2b : compilation `d1` et téléversement USB réussis ; RAM statique 54 436 octets, Flash 606 507 octets (build dev.3). Démarrage, portail, accès direct, reconnexion, icônes et message confirmés par le propriétaire. RC1c : accueil, thème sombre et météo hors ligne validés. HTTP : 36/36 fichiers vérifiés sur réseau domestique ; test accès direct et navigation répétée également confirmés par le propriétaire. Pas de campagne instrumentée longue ni de test sur carte vierge.

Contrôles ciblés : `python tools/test_wifi_portal_boot.py`, `python tools/test_status_integration.py`, `node tools/test_wifi_ui.cjs`, `node tools/test_offline_appearance.cjs`, `node tools/test_weather_ui.cjs`. Vérifier les artefacts signés de la version finale et effectuer un essai de mise à jour officielle avant de considérer ce parcours qualifié.

## Qualification 3.11.2

Le propriétaire a confirmé le nouveau comportement nocturne, le fondu et la correction de saisie sur son horloge. Tests ciblés : `node tools/test_night_input.cjs`, `g++ -std=c++11 -Iinclude tools/test_night_fade.cpp -o night_fade_test`, puis exécution du binaire, et `python tools/validate.py --source-only`. Vérifier la mise à jour officielle signée avant de qualifier ce parcours.
