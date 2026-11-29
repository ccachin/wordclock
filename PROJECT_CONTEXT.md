# Contexte du projet Wordclock

## Objectif et public

Présenter Wordclock d’abord comme un objet lumineux et personnalisable, agréable à découvrir et simple à utiliser. Les personnes qui découvrent l’objet et ses propriétaires sont prioritaires ; les makers et développeurs trouvent ensuite la fabrication, les sources et la documentation. Le site est statique et autonome. La version stable du firmware et de l’interface embarquée est 3.9.0 et reste gelée.

La démonstration interactive `demo/` reste disponible comme fonction secondaire. La priorité éditoriale est la photographie du produit et une présentation fidèle. Ne pas transformer le site en boutique ni laisser entendre qu’une offre commerciale existe.

## Dépôts et branches

- Le dépôt principal `Wordclock-2.0-1` contient les sources et la documentation de référence.
- Le worktree `Wordclock-Pages` correspond à `gh-pages`, site et distribution des mises à jour.
- `Wordclock-Website-Preview` contenait la proposition graphique initiale et les photographies préparées.
- `main` est la version stable, `develop` les développements futurs, `gh-pages` le site/distribution. Le tag stable est `v3.9.0`.
- Les remotes configurés sont `origin` (dépôt public `ccachin/wordclock`) et `legacy` (archive historique privée).

## Architecture du site

- `index.html`, `assets/` : vitrine et médias.
- `demo/` : horloge virtuelle HTML/CSS/JavaScript autonome.
- `data/themes.json` : catalogue généré des 14 ambiances d’usine. `ambiances/index.html` rend le catalogue complet ; `assets/ambience-gallery.js` alimente cette page et la sélection sur l’accueil.
- `data/ambience-media.json` : manifeste central pour remplacer l’aperçu d’un thème par une vraie image ou vidéo (`items` indexé par ID, chemins média relatifs à la racine du site). Les cartes restantes sont des simulations indicatives.
- Les aperçus physiques de l’accueil et de la galerie utilisent `WordclockStudioVisual.rearSample`, `sampleSpec` et `animateSample` du stable 3.9.0. Ils placent 20 sources autour du PCB, diffusent le halo sur le mur derrière une face carrée noire opaque qui masque les LED, et représentent les vis et plaques. Les couleurs, harmonies, effets et vitesses proviennent du catalogue officiel ; les effets suivent le moteur de prévisualisation firmware. `prefers-reduced-motion` désactive les animations.
- `tools/generate_weather_examples.py` extrait les règles WMO, palettes avant/arrière et dérogations d’effets du firmware 3.9.0 vers `data/weather-examples.json`. L’accueil propose cinq exemples sélectionnables ; aucune météo en direct ni requête météo n’est effectuée par le site. La météo est expérimentale et facultative en stable 3.9.0.
- `tools/generate_theme_catalog.py` : extraction reproductible des lignes `WC_FACTORY_THEME_ROWS` de `include/factory_theme_data.h`.
- `guide/index.html` et `guide/guide.css` : guide utilisateur imprimable en A5 recto-verso ; `guide/guide-rapide.pdf` est son export vérifié.
- `guide/site-qr.svg` : QR vectoriel vers le site public, généré par `tools/generate_guide_qr.py`.
- `catalog.json` et `releases/` appartiennent au mécanisme de mise à jour, pas au site éditorial.

## Références techniques

- Matrice avant : 11 × 11, 121 LED ; éclairage arrière : 20 LED ; total : 141.
- Quatre LED minute supplémentaires ont les indices 117 à 120. La façade est une matrice logique de 121 positions, les quatre points occupant sa dernière ligne.
- Le calcul officiel des mots est dans `src/wordclock.cpp`; l’ordre des lettres et une implémentation JavaScript de prévisualisation sont dans `data/www/studio-visual.js`.
- Les ambiances d’usine sont déclarées dans `include/factory_theme_data.h`; leur catalogue web doit être regénéré depuis cette source.
- Les fonctions JavaScript de simulation sont sans appels réseau vers le firmware. Seule l’horloge réelle du navigateur est lue localement.
- La matrice de lecture dans l’exemple « 3 h 17 » allume IL EST, TROIS, HEURES, ET, QUART et deux étoiles.
- La version 3.9.0 crée initialement le réseau direct `Wordclock-XXXXXX` (SSID suffixé de l’identifiant à six caractères hexadécimaux) avec le mot de passe Wi-Fi partagé `Wordclock123`. Le portail déclenché depuis Réglages utilise le SSID `Wordclock-Setup` et le même mot de passe. L’adresse locale du portail est `http://192.168.4.1`; une fois l’horloge sur le réseau domestique, l’adresse recommandée est `http://wordclock.local`.
- Les procédures d’interface du guide ont été contrôlées contre `src/wifi_manager.cpp`, `data/www/index.html`, `data/www/app.js` et `data/www/setup.js` de la base stable, ainsi que le `web.zip` 3.9.0 livré dans `releases/`.

## Licences et provenance

Les contributions logicielles originales du dépôt principal sont sous MIT dans la mesure des droits détenus par leurs auteurs. La notice MIT et l’attribution accompagnent l’algorithme de matrice adapté dans la démo. La provenance du projet amont et les droits sur les éléments hérités ou tiers restent régis par `NOTICE.md` et leurs licences respectives ; ne pas supposer que tout le projet est redistribuable sous MIT.

## Contraintes de publication

Aucun commit, push ou déploiement public sans accord. Ne pas modifier le firmware 3.9.0, l’interface embarquée, les versions de composants, les artefacts/signatures, `catalog.json`, `releases/**`, `.gitattributes` ou `.nojekyll`. Aucune clé privée ne doit être recherchée ou lue.

## Décisions de conception

- Site sans framework lourd, adapté ordinateur et smartphone, avec accent sur l’objet et sa lumière.
- Navigation principale : Découvrir, Ambiances, Utilisation, Le projet. Sources, téléchargements et ressources techniques restent dans Le projet ou le pied de page.
- La page `/ambiances/` affiche les 14 thèmes du catalogue officiel ; l’accueil présente les aperçus physiques d’Intemporel, Océan et Prisme. Le rendu physique est généralisé aux cartes sans média. `data/ambience-media.json` sert de point unique d’association des médias réels futurs. Les aperçus demeurent indicatifs.
- Le guide rapide décrit d’abord le réseau direct initial, puis l’ouverture du portail `Wordclock-Setup` depuis Réglages. `Wordclock123` est le mot de passe du point d’accès Wordclock cité par le code 3.9.0, pas le mot de passe administrateur ni celui du réseau domestique.
- Les captures réelles de l’interface sur smartphone ne sont pas encore disponibles ; aucune zone « visuels à venir » n’est affichée.
- La météo est une option, expérimentale selon la documentation stable 3.9.0 ; elle ne doit pas être présentée comme nécessaire ni comme garantie.
- Priorité initiale : matrice fidèle, indicateurs minute, heure temps réel ou simulée, éclairages avant et arrière.
- Le dépôt principal peut être inaccessible à certaines commandes Git dans l’environnement Codex. Ne pas changer configuration ou permissions pour contourner cela ; poursuivre les vérifications en lecture permise et signaler les limites.
