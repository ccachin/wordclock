# Feuille de route

Les lots ci-dessous avancent localement dans `gh-pages`. La publication nécessite l’accord explicite du propriétaire.

| Lot | État | Résultat / prochaine action |
|---|---|---|
| 1. Accueil orienté produit | Terminé (version locale) | Hero photo, navigation simplifiée, lecture de l’heure, usages et projet. |
| 2. Horloge virtuelle | Conservé, secondaire | Démo existante préservée dans `demo/`; le développement du simulateur complet est suspendu. |
| 3. Galerie des ambiances | Terminée, amélioration locale | `/ambiances/` et l’accueil partagent le rendu physique à 20 LED pour les ambiances sans média ; effets avant/arrière tirés du catalogue. Ajouter ultérieurement des photos/vidéos réelles via le manifeste central. |
| 4. Utilisation et FAQ | Première étape terminée | Connexion, navigation dans les thèmes, luminosité et mode nuit expliqués ; compléter au fil des retours. |
| 5. Guide utilisateur rapide | Première version terminée | HTML et PDF A5 recto-verso ; cinq étapes Wi-Fi clarifiées, dépannage hors Internet et QR automatiquement décodé depuis le PDF. Un essai sur téléphone reste utile avant tirage. |
| 6. Documentation et ressources projet | Première étape terminée | Matériel, guide complet, sources, release stable et licences sont accessibles. |
| 7. Téléchargements et finitions | À venir | Présenter les releases sans modifier le système de mise à jour ; vérifier l’accessibilité et les petits écrans. |
| 8. Publication du site | En attente | Revue finale et accord explicite avant publication. |
| 9. Section météo immersive | Première version terminée | Cinq exemples de conditions tirés automatiquement des règles/palettes 3.9.0, sans données en direct ; fonction stable présentée comme expérimentale. |

## État initial

- Worktree `gh-pages` propre et à jour avec `origin/gh-pages` lors du premier audit.
- Dossier principal : certaines commandes Git échouent par restriction/erreur d’accès dans l’environnement Codex. Aucune configuration Git, permission Windows ou worktree n’a été modifié pour contourner ce problème.
- Fichiers protégés de mises à jour : ne pas toucher ; comparer leur empreinte avant et après chaque lot.

## Journal

### 2026-11-29 — Départ des lots 1 et 2

- Intégration de la page d’accueil et des trois visuels de prévisualisation.
- Construction initiale de l’horloge virtuelle et du générateur de catalogue des ambiances.
- Vérification Playwright à 1440 px et 390 px : pas de débordement horizontal, aucune erreur JavaScript ou requête échouée ; à 12:34 les quatre indicateurs minute s’allument.
- Le serveur de test est disponible localement sur `http://127.0.0.1:8766/`.
- Comparaison avec `HEAD` : `catalog.json`, `releases/**`, `.gitattributes` et `.nojekyll` inchangés.
- Suite : enrichir la galerie des ambiances, puis avancer sur les autres lots.

### 2026-11-29 — Réorientation vers le produit et guide

- Accueil remanié pour prioriser l’objet, ses ambiances, son usage et les propriétaires ; la démo reste dans `demo/` comme lien secondaire.
- Galerie de six aperçus simulés tirés de `data/themes.json`, avec description claire de leur nature indicative.
- Section utilisation et FAQ ajoutées. Les captures réelles d’interface mobile restent à fournir.
- Guide rapide créé en HTML imprimable et exporté en PDF A5 sur deux pages. La procédure réseau a été vérifiée contre les sources 3.9.0 : point d’accès initial `Wordclock-XXXXXX`, portail de configuration `Wordclock-Setup`, mot de passe partagé `Wordclock123`, adresse portail `192.168.4.1`, puis `wordclock.local` sur le réseau domestique.
- Vérifications effectuées : navigation et noms accessibles, FAQ, chargement des six ambiances et QR SVG ; pas d’erreur JavaScript ni de débordement sur Chromium à 1440 px et 390 px.
- PDF régénéré depuis le HTML : deux pages A5 (148 × 210 mm), textes et illustrations vérifiés visuellement et extraits ; téléchargement vérifié. Les liens intégrés au PDF pointent vers le site public et GitHub, aucun ne pointe vers localhost.
- Le QR est un SVG valide, chargé dans Chromium et intégré au PDF ; son scan physique avec un téléphone reste à confirmer avant impression.
- `catalog.json`, `releases/**`, `.gitattributes` et `.nojekyll` restent inchangés par rapport à `HEAD`.

### 2026-11-29 — Ajustements ciblés galerie, accueil et guide

- Accueil : repères « 14 ambiances », « Sans application », « À votre rythme » ; suppression des positions de matrice et du bloc de visuels indisponibles. Le CTA principal ouvre `/ambiances/`; la démonstration reste secondaire.
- Quatre bénéfices sont présentés : personnalisation des couleurs, animations/transitions, météo facultative (expérimentale en 3.9.0), programmation et mode nuit.
- Nouvelle galerie complète des 14 thèmes, alimentée par `data/themes.json`. Le manifeste `data/ambience-media.json` associe des médias futurs aux thèmes par identifiant ; aperçus simulés explicitement identifiés en attendant.
- Guide : titres simplifiés, cinq étapes distinctes pour la première connexion, identifiant XXXXXX expliqué, bascule explicite entre `Wordclock-Setup` et le Wi-Fi domestique, texte d’aide après coupure hors Internet, fond blanc et matrice agrandie. Contenu contrôlé contre les libellés et le comportement stables 3.9.0.
- Correction du générateur QR : ses zones de format sont désormais réservées avant l’encodage des données. Décodage automatique effectué depuis le raster du PDF : `https://ccachin.github.io/wordclock/`. PDF confirmé à deux pages A5 (420 × 595 pt environ) et vérifié visuellement.
- Playwright sur ordinateur (1440 px) et smartphone (390 px), accueil, galerie, guide et démo : navigation OK, galerie complète (14 cartes), aucun débordement horizontal, aucune erreur JS/requête échouée ; le bloc provisoire est absent.
- Recherche de confidentialité : pas de chemins locaux, adresses personnelles, jetons ou clés dans la documentation de suivi et les outils. Les noms/URL du dépôt public et le mot de passe Wi-Fi d’usine de la version stable affiché dans le guide sont des données fonctionnelles publiques attendues.
- Aucun fichier de contrôle `page-1-check.png`/`page-2-check.png` n’a été trouvé dans `guide/` ni dans le dossier QA ; ils ne sont pas dans le site publié.
- Aucun commit, push ou déploiement. `catalog.json`, `releases/**`, `.gitattributes` et `.nojekyll` sont inchangés.

### 2026-11-29 — Halo animé des aperçus d’ambiances

- Cette première approche CSS sur les cartes de la galerie est remplacée le même jour par le rendu basé sur les 20 LED de la prévisualisation embarquée, pour les trois ambiances soumises à validation ci-dessous.
- Fichiers touchés : `assets/ambience-gallery.js`, `assets/site.css`, `AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`.
- Playwright sur `/ambiances/` en 1440 px et 390 px : 14 cartes, matrice avant et halo présents pour chacune, animations calculées selon `rearEffect` (5 fixes, 9 animées), pas de débordement, erreurs JS ou requêtes échouées. Vérification visuelle faite sur les deux formats ; l’arc-en-ciel s’arrête bien avec `prefers-reduced-motion`.
- Aucun changement aux fichiers de mise à jour protégés, aucun commit/push/déploiement.

### 2026-11-29 — Trois aperçus avec géométrie physique

- Accueil limité aux trois propositions demandées : Intemporel (fixe), Océan (respiration) et Prisme (arc-en-ciel). Les autres thèmes de la galerie gardent leur rendu précédent jusqu’à validation.
- Nouveau rendu combiné : scène murale sombre, 20 LED disposées autour du PCB et floutées derrière une face carrée noire opaque. Les LED sont masquées par la façade ; quatre vis et plusieurs épaisseurs de plaques sont représentées.
- Réutilisation de `WordclockStudioVisual.rearSample`, `sampleSpec` et `animateSample` depuis `data/www/studio-visual.js` stable 3.9.0 ; les paramètres de couleur, d’effet et de vitesse proviennent de `data/themes.json`. Les fonctions utilisées sont créditées dans `NOTICE.md`.
- Vérifications effectuées : test amont `test_theme_samples.cjs` réussi (1 010 cas d’effets/vitesses/tailles et contrôle des 20 positions). Playwright accueil à 1440 px et 390 px : exactement trois cartes, 121 éléments de matrice, façade carrée opaque, quatre vis et 20 positions LED uniques derrière la face ; effets et animations attendus (fixe, respiration, arc-en-ciel), aucune erreur JS/réseau ni débordement. Capture visuelle des deux formats contrôlée. Les 11 autres ambiances gardent leur aperçu précédent.
- Aucun changement aux fichiers de mise à jour protégés, aucun commit/push/déploiement ; généralisation en attente de validation.

### 2026-11-29 — Galerie généralisée et section météo

- Le rendu validé est généralisé aux 14 ambiances ; face agrandie d’environ 15 %, halo arrière plus diffus. Couleurs, harmonies et effets avant/arrière sont issus du catalogue et des aides de rendu de la version stable.
- Ajout après la galerie d’une section météo immersive avec cinq exemples sélectionnables (soleil, nuages, pluie, neige, orage), reprenant le même objet et halo à 20 LED. La fonction est indiquée comme expérimentale (3.9.0), facultative, et les exemples ne sont pas une météo en direct.
- `tools/generate_weather_examples.py` produit `data/weather-examples.json` en extrayant les conditions, couleurs et effets depuis `weather_logic.h` et `weather_manager.cpp` du dépôt principal (lecture seule). Intensité d’illustration à 100 % pour restituer la palette firmware sans en altérer les couleurs.
- Contrôles navigateur sur ordinateur (1440 px) et smartphone (390 px) : galerie complète de 14 cartes, proportions carrées, animations attendues, section météo placée après les ambiances, choix des conditions, neige respirante, mode réduction des animations respecté ; aucune erreur JavaScript/réseau ni débordement horizontal.
- Test firmware `test_theme_samples.cjs` : succès sur 1 010 combinaisons d’effets, vitesses et nombres de LED. La génération météo a été rejouée et comparée pour vérifier sa reproductibilité.
- Fichiers protégés inchangés ; aucun firmware/interface embarquée modifié, aucun commit, push ou déploiement.
