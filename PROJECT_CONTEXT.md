# Contexte du projet Wordclock

## Objectif et public

Présenter Wordclock d’abord comme un objet lumineux et personnalisable, agréable à découvrir et simple à utiliser. Les personnes qui découvrent l’objet et ses propriétaires sont prioritaires ; les makers et développeurs trouvent ensuite la fabrication, les sources et la documentation. Le site est statique et autonome. La version publique de référence avant publication est 3.9.0 ; la 3.10.0 est candidate stable.

La démonstration interactive `demo/` reste disponible comme fonction secondaire. La priorité éditoriale est la photographie du produit et une présentation fidèle. Ne pas transformer le site en boutique ni laisser entendre qu’une offre commerciale existe.

## Dépôts et branches

- Le dépôt principal `Wordclock-2.0-1` contient les sources et la documentation de référence.
- Le worktree `Wordclock-Pages` correspond à `gh-pages`, site et distribution des mises à jour.
- `Wordclock-Website-Preview` contenait la proposition graphique initiale et les photographies préparées.
- `main` est la version stable, `develop` les développements futurs, `gh-pages` le site/distribution. Le tag public de référence avant publication est `v3.9.0`.
- Les remotes configurés sont `origin` (dépôt public `ccachin/wordclock`) et `legacy` (archive historique privée).

## Architecture du site

- `index.html`, `assets/` : vitrine et médias.
- `demo/` : horloge virtuelle HTML/CSS/JavaScript autonome.
- `data/themes.json` : catalogue généré des 14 ambiances d’usine. `ambiances/index.html` rend le catalogue complet ; `assets/ambience-gallery.js` alimente cette page et la sélection sur l’accueil.
- `assets/images/day.webp`, `night.webp`, `rear.webp` : photographies du produit utilisées par la vitrine. Les médias additionnels sont facultatifs. `data/ambience-media.json` permet de remplacer par ID un aperçu par une vraie image ou vidéo, avec chemins relatifs à la racine.
- Les aperçus physiques de l’accueil et de la galerie utilisent `WordclockStudioVisual.rearSample`, `sampleSpec` et `animateSample` du stable 3.9.0. Ils placent 20 sources autour du PCB, diffusent le halo sur le mur derrière une face carrée noire opaque qui masque les LED, et représentent les vis et plaques. Les couleurs, harmonies, effets et vitesses proviennent du catalogue officiel ; les effets suivent le moteur de prévisualisation firmware. `prefers-reduced-motion` désactive les animations.
- `tools/generate_weather_examples.py` extrait les règles WMO, palettes avant/arrière et dérogations d’effets du firmware 3.9.0 vers `data/weather-examples.json`. L’accueil propose désormais sept exemples sélectionnables ; aucune météo en direct ni requête météo n’est effectuée par le site. La météo est expérimentale et facultative en stable 3.9.0.
- `tools/generate_theme_catalog.py` : extraction reproductible des lignes `WC_FACTORY_THEME_ROWS` de `include/factory_theme_data.h`.
- Génération catalogue : lancer `python tools/generate_theme_catalog.py` depuis la racine avec le dépôt principal stable voisin lisible. Ne pas éditer manuellement les données officielles dans `data/themes.json`.
- Génération des aperçus : `assets/ambience-gallery.js` consomme `data/themes.json`, le manifeste média et `assets/studio-visual-preview.js` (adaptation créditée des fonctions de prévisualisation 3.9.0). La galerie montre 14 thèmes, l’accueil en montre trois. Vingt LED arrière et les helpers `rearSample`, `sampleSpec`, `animateSample` représentent les effets/vitesses ; la façade carrée opaque masque les sources. `prefers-reduced-motion` réduit les animations.
- Génération météo : `python tools/generate_weather_examples.py` extrait les règles, palettes et effets du firmware 3.9.0 vers `data/weather-examples.json`. L’accueil présente sept exemples sans météo en direct. La fonction est expérimentale et facultative en 3.9.0.
- `guide/index.html` et `guide/guide.css` : guide utilisateur imprimable en A5 recto-verso ; `guide/guide-rapide.pdf` est son export vérifié.
- `guide/site-qr.svg` : QR vectoriel vers le site public, généré par `python tools/generate_guide_qr.py`. Générer le PDF en imprimant `guide/index.html` depuis un navigateur au format A5 sur deux pages ; vérifier pages, liens et QR après modification.
- `catalog.json` et `releases/` appartiennent au mécanisme de mise à jour, pas au site éditorial.

## Références techniques

- Matrice avant : 11 × 11, 121 LED ; éclairage arrière : 20 LED ; total : 141.
- Quatre LED minute supplémentaires ont les indices 117 à 120. La façade est une matrice logique de 121 positions, les quatre points occupant sa dernière ligne.
- Le calcul officiel des mots est dans `src/wordclock.cpp`; l’ordre des lettres et une implémentation JavaScript de prévisualisation sont dans `data/www/studio-visual.js`.
- Les ambiances d’usine sont déclarées dans `include/factory_theme_data.h`; leur catalogue web doit être regénéré depuis cette source.
- Les fonctions JavaScript de simulation sont sans appels réseau vers le firmware. Seule l’horloge réelle du navigateur est lue localement.
- La matrice de lecture dans l’exemple « 3 h 17 » allume IL EST, TROIS, HEURES, ET, QUART et deux étoiles.
- La version 3.9.0 crée le réseau temporaire `Wordclock-XXXXXX` (suffixe propre à l’horloge). Depuis les réglages, `Wordclock-Setup` ouvre le portail de configuration ; `wordclock.local` est l’adresse recommandée sur le réseau domestique. Le guide détaille le parcours sans donnée propre à une installation.
- Les procédures d’interface du guide ont été contrôlées contre `src/wifi_manager.cpp`, `data/www/index.html`, `data/www/app.js` et `data/www/setup.js` de la base stable, ainsi que le `web.zip` 3.9.0 livré dans `releases/`.

## Licences et provenance

Les contributions logicielles originales du dépôt principal sont sous MIT dans la mesure des droits détenus par leurs auteurs. La notice MIT et l’attribution accompagnent l’algorithme de matrice adapté dans la démo. La provenance du projet amont et les droits sur les éléments hérités ou tiers restent régis par `NOTICE.md` et leurs licences respectives ; ne pas supposer que tout le projet est redistribuable sous MIT.

## Contraintes de publication

Aucun commit, push ou déploiement public sans accord. Ne pas modifier le firmware 3.9.0, l’interface embarquée, les versions de composants, les artefacts/signatures, `catalog.json`, `releases/**`, `.gitattributes` ou `.nojekyll`. Aucune clé privée ne doit être recherchée ou lue.

Le site se publie depuis `gh-pages` via `origin/gh-pages` après revue du staging et du diff. Ne pas modifier `main`, `develop` ou les tags. Les indispensables du système de mise à jour sont `catalog.json`, `releases/**`, `.gitattributes` (préservation binaire) et `.nojekyll` ; ils restent inchangés lors d’une publication éditoriale.

## Décisions de conception

- Site sans framework lourd, adapté ordinateur et smartphone, avec accent sur l’objet et sa lumière.
- Navigation principale : Découvrir, Ambiances, Utilisation, Le projet. Sources, téléchargements et ressources techniques restent dans Le projet ou le pied de page.
- La page `/ambiances/` affiche les 14 thèmes du catalogue officiel ; l’accueil présente les aperçus physiques d’Intemporel, Océan et Prisme. Le rendu physique est généralisé aux cartes sans média. `data/ambience-media.json` sert de point unique d’association des médias réels futurs. Les aperçus demeurent indicatifs.
- Le guide rapide décrit d’abord le réseau direct initial, puis l’ouverture du portail `Wordclock-Setup` depuis Réglages ; il ne contient pas de données propres à une installation.
- Les captures d’interface supplémentaires et photos/vidéos sont facultatives et non bloquantes ; aucune zone « visuels à venir » n’est affichée.
- La météo est une option expérimentale dans la version stable 3.9.0 ; elle ne doit pas être présentée comme nécessaire ni comme garantie.
- Priorité initiale : matrice fidèle, indicateurs minute, heure temps réel ou simulée, éclairages avant et arrière.
- Le dépôt principal peut être inaccessible à certaines commandes Git dans l’environnement Codex. Ne pas changer configuration ou permissions pour contourner cela ; poursuivre les vérifications en lecture permise et signaler les limites.

## Wordclock 4.0 — étude distincte

Piste future non commencée, sans branche ni dépôt dédié. Inventaire à confirmer : jusqu’à 48 jeux de grandes cartes PCB avant/arrière fabriqués par PCBWay en 2020, WS2812 et condensateurs déjà soudés ; autres pièces majoritairement en stock. Intention d’étudier le maintien des grandes cartes LED et le remplacement du Wemos D1 R1 par un microcontrôleur compact, peut-être Seeed XIAO ESP32 (modèle non choisi). Un nouveau PCB de commande et alimentation USB-C serait à concevoir. Mesurer la consommation réelle ; porter le firmware sur ESP32 en conservant les fonctions et séparer strictement les mises à jour ESP8266/ESP32. Kit ou horloge assemblée, couleurs de façade et texte arrière personnalisable restent des pistes. Coûts, conformité produit et droits commerciaux sur éléments hérités à vérifier. Stable 3.9.0 gelée ; aucun portage ESP32 ne démarre dans la phase du site.

## Wordclock 3.10.0 — finalisation (2026-11-30)

Le lot expérimental du 29 novembre est remplacé par le moteur validé sur horloge : animations météo avant/arrière, éclairs naturels, simulation locale, aperçu réel à 20 LED, restauration du thème et sauvegarde automatique. Documentation : `docs/developer/weather-animations.md` dans le dépôt firmware. Commits firmware `713e8bb`, `0042f69`, `eca13d1` ; site `254fa50`. Compilation d1 réussie avant versionnement (53 956 octets RAM, 612 719 octets flash). Validation finale du binaire de production, signature et publication restent à effectuer. Le catalogue et les releases historiques restent intacts ; aucun changement au projet 4.0.

## Wordclock 3.11.0 — expérience météo (2026-12-07)

La 3.10.0 est la base publiée. Le commit firmware `d67e884` apporte la recherche automatique, la localité persistante, les prévisions sur quatre jours et la séparation affichage/éclairage. Validation matérielle confirmée ; release de développement signée et vérifiée. Publication stable à effectuer après finalisation. L’installateur usine reste un chantier indépendant : image 3.10.0 vérifiée logiciellement, essai sur ESP vierge encore nécessaire. Vérifier les conditions commerciales du fournisseur météo avant distribution payante.

## Wordclock 3.11.1 — accès direct et configuration Wi-Fi (2026-12-11)

Le commit `551cd98` (tag `v3.11.1`) est la base stable : portail Wi-Fi isolé au redémarrage, accueil guidé, mode manuel, thème sombre par défaut, signalisation sur la matrice et météo masquée hors ligne. Firmware RC2b et interface RC1c validés sur Wemos D1 R1 ; transferts HTTP séquentiels et usage navigateur validés en accès direct et sur réseau domestique. La release finale a été compilée, signée et vérifiée ; les tests natifs C++ ont été ignorés lors de cette validation Windows faute de compilateur hôte. Le test de mise à jour officielle reste à effectuer. L’installation sur ESP8266 vierge n’est pas qualifiée ; le chantier Factory reste séparé.

## Wordclock 3.11.2 — mode nuit (2026-12-11)

Le commit `8c780d2` (tag `v3.11.2`) conserve les ambiances, la météo et les programmations horaires pendant le mode nuit. Les trois comportements nocturnes s’appliquent au rendu lumineux, avec un fondu fixe de cinq secondes à l’entrée et à la sortie. Les horaires sont enregistrés après validation de la saisie, sans écrasement pendant l’édition. Les correctifs ont été validés sur la Wordclock ; la release finale a été compilée, signée et vérifiée. Les tests natifs C++ ont été ignorés lors de la validation Windows faute de compilateur hôte. La mise à jour officielle reste à tester. Le chantier Factory demeure séparé.
