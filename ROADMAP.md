# Feuille de route

La première phase du site est terminée et validée. Le site public est `https://ccachin.github.io/wordclock/`. Les photographies et vidéos supplémentaires sont des améliorations facultatives.

| Lot | État | Résultat / prochaine action |
|---|---|---|
| 1. Accueil et présentation | Terminé | Présentation produit, usages, quatre bénéfices, navigation et photographies du produit. |
| 2. Horloge virtuelle | Conservée en secondaire | Démonstration interactive autonome ; pas d’extension prévue dans cette phase. |
| 3. Galerie d’ambiances | Terminée | Catalogue complet de 14 thèmes, aperçus physiques animés et manifeste central pour médias réels facultatifs. |
| 4. Utilisation et FAQ | Terminé | Parcours Wi-Fi, thèmes, éclairage, programmation et réponses courantes. |
| 5. Guide rapide | Terminé | HTML et PDF A5 recto-verso, procédure alignée sur 3.9.0, QR décodé depuis le PDF. |
| 6. Mode météo | Terminé, option expérimentale | Exemples visuels générés depuis les règles/palettes 3.9.0, sans météo en direct. |
| 7. Documentation et synchronisation | Clôture | Documents de reprise actualisés ; état de branche et intégrité des fichiers protégés vérifiés. |
| 8. Photos/vidéos supplémentaires | Facultatif | À associer ultérieurement via le manifeste média ; non bloquant. |

## Wordclock 4.0 — étude future distincte

Pas de branche ni dépôt dédié créé. Aucun développement ESP32 commencé. Voir `PROJECT_CONTEXT.md` pour les hypothèses d’inventaire, le maintien des grandes cartes LED, les pistes de microcontrôleur/PCB USB-C, mesures électriques, séparation des mises à jour, commercialisation et vérifications de conformité/droits. Tous ces points restent à étudier, pas des décisions techniques.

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
- Guide rapide créé en HTML imprimable et exporté en PDF A5 sur deux pages. Parcours Wi-Fi vérifié contre les sources 3.9.0 : point d’accès initial `Wordclock-XXXXXX`, portail `Wordclock-Setup`, puis accès sur le réseau domestique via `wordclock.local`.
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

### 2026-11-29 — Clôture de phase

- Version actuelle validée ; ajouts de photographies ou vidéos classés comme améliorations facultatives.
- État observé avant clôture : `gh-pages` à `3ef70a3`, égal à la référence locale `origin/gh-pages`. Réseau/DNS de l’environnement ne résout pas GitHub ni le domaine public ; l’accès public et un `ls-remote` frais sont donc non vérifiés ici. Les tests précédents desktop/mobile restent valables.
- Le commit de site comprenait un cache Python `tools/__pycache__/generate_guide_qr.cpython-312.pyc`, à retirer/ignorer. La démo, le guide HTML/PDF/QR et les notices existent localement sans suivi Git et sont nécessaires aux liens du site ; les ajouter au commit de clôture après vérification.
- `catalog.json`, `releases/**`, `.gitattributes` et `.nojekyll` sans différence contre la référence locale `origin/gh-pages`.
- Documentation de reprise inclut les générateurs, aperçus, météo, guide, procédure de publication et étude Wordclock 4.0. Stable 3.9.0 reste gelée.

### 2026-11-30 — Finalisation 3.10.0

- Animations météo et interface validées sur horloge de développement ; documentation et site actualisés.
- Le moteur expérimental initial est remplacé par le moteur final ; mapping arrière des repères 122–141 vers indices 121–140.
- Compilation de production réussie avant versionnement ; validation matérielle finale et signature encore nécessaires.
- Guide rapide HTML/PDF harmonisé avec la 3.10.0.
- Publication coordonnée à effectuer après validation, sans réécrire les anciennes releases.

### 2026-12-07 — Finalisation 3.11.0

- Expérience météo validée sur horloge et tests web réussis ; RAM statique 54 512 octets, flash 616 067 octets.
- Dépendances Node.js déjà verrouillées dans `tools/` ; contrôle préalable ajouté.
- Actualiser le guide et publier la release signée après validation finale.
- Reprendre ensuite l’installateur usine sur la 3.11.0, valider un ESP vierge, puis développer la programmation en série et la traçabilité.
- Clarifier la licence du service météo avant toute distribution commerciale.

### 2026-12-11 — Finalisation 3.11.1

- Portail Wi-Fi isolé, accès direct, mode manuel, météo hors ligne et icônes système validés sur l’horloge.
- Transferts HTTP validés en usage courant ; pas de modification du serveur de production.
- Sources et documentation firmware publiées sur `main` et `develop` (`551cd98`, tag `v3.11.1`). Release signée et vérifiée ; validation de la mise à jour officielle encore nécessaire.
- Actualisation du catalogue et du guide rapide HTML/PDF ; publication du site à finaliser.
- Installation Factory différée jusqu’à disponibilité d’une carte de test ; icône de mise à jour et harmonisation graphique du portail reportées.

### 2026-12-11 — Finalisation 3.11.2

- Mode nuit : ambiance active et météo conservées, fondu fixe de cinq secondes, correction de la saisie des horaires. Validé sur le matériel.
- Sources et documentation publiées sur `main` et `develop` (`8c780d2`, tag `v3.11.2`). Release signée et vérifiée ; mise à jour officielle à valider.
- Installation Factory sur ESP8266 vierge toujours à qualifier ; aucune modification de ce chantier.
