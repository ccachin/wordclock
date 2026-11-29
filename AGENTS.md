# Règles du projet Wordclock Pages

## Périmètre

- Ce worktree contient le site public statique Wordclock, servi par GitHub Pages.
- Le firmware et l’interface embarquée sont gelés en version 3.9.0. Les sources du dépôt principal sont consultées en lecture seule comme références, sauf demande explicite contraire.
- Le site ne dépend d’aucun serveur applicatif, base de données, horloge physique ou API du firmware.
- Présenter Wordclock d’abord comme un objet lumineux, décoratif, personnalisable et facile à utiliser. Les visiteurs et propriétaires d’horloge sont prioritaires ; la fabrication et le code restent accessibles dans « Le projet ».
- Garder la démonstration dans `demo/` comme fonction secondaire. Ne pas développer un simulateur complet sans nouvelle demande.
- Ne pas suggérer de vente ou de disponibilité commerciale.

## Fichiers protégés

- Ne jamais modifier `catalog.json`, `releases/**`, `.gitattributes` ou `.nojekyll` pendant le développement du site.
- Ne pas modifier les remotes, permissions Windows ou worktrees pour contourner un problème d’accès.
- Ne pas supprimer de branches, créer de commit, pousser ou publier sans accord explicite. Pour la clôture approuvée du site, seuls les commits sur `gh-pages` sont autorisés ; ne jamais modifier `main`, `develop` ou les tags.
- Ne jamais écraser des modifications locales non examinées.

## Développement

- Privilégier HTML, CSS et JavaScript standards, sans dépendance lourde injustifiée.
- Garder le moteur de démonstration indépendant des API embarquées. Réutiliser les règles officielles plutôt que les réinventer.
- Générer le catalogue des ambiances depuis `include/factory_theme_data.h` avec `tools/generate_theme_catalog.py`; ne pas éditer à la main les paramètres générés.
- Les photos principales résident dans `assets/images/` (`day.webp`, `night.webp`, `rear.webp`). Les médias supplémentaires sont facultatifs. Ne jamais publier de capture QA, cache `__pycache__` ou fichier `*.pyc`.
- Générer les exemples météo avec `python tools/generate_weather_examples.py` depuis `include/weather_logic.h` et `src/weather_manager.cpp` du firmware 3.9.0 en lecture seule. Ne pas dupliquer les règles ou palettes météo dans la page ; les exemples sont illustratifs, sans requête météo en direct.
- Les aperçus d’ambiance simulés doivent être explicitement identifiés comme tels, reprendre noms/descriptions/couleurs officiels et ne pas inventer de comportement lumineux. La galerie publique affiche les 14 ambiances depuis `data/themes.json`. Les médias réels sont associés par identifiant dans `data/ambience-media.json` (`image` avec `src`/`alt`, ou `video` avec `src`, `poster` facultatif et `alt`) ; les chemins sont relatifs à la racine du site. Ne pas fabriquer de fausses photos/vidéos/captures.
- Pour les aperçus physiques, réutiliser les aides `rearSample`, `sampleSpec` et `animateSample` de `WordclockStudioVisual` (stable 3.9.0) : 20 LED sur le périmètre PCB, halo diffusé sur le mur derrière une face noire opaque, carrée et masquante. Ne pas représenter le halo par un anneau au-dessus de la face. Garder les effets/vitesses alignés sur le catalogue et respecter `prefers-reduced-motion`.
- Le mode météo est facultatif et documenté comme expérimental dans le firmware stable 3.9.0.
- Le guide rapide doit rester imprimable en A5 recto-verso et s’aligner sur les libellés et parcours vérifiés dans la version stable 3.9.0. Générer le PDF depuis l’HTML et vérifier ses deux pages, ses liens et le QR depuis le PDF rasterisé. Ne pas publier d’identifiants propres à une installation ou de mot de passe administrateur.
- Maintenir `PROJECT_CONTEXT.md` et `ROADMAP.md` au fil des décisions et lots réalisés.
- Respecter les licences et conserver les notices des portions de code reprises. Les droits hérités ou tiers ne sont pas présumés couverts par MIT.
- Éviter toute donnée personnelle inutile dans les pages et fichiers de suivi. Le nom du propriétaire n’est utilisé que là où le site l’affiche déjà volontairement.

## Vérification

- Pour les changements d’interface, vérifier le site par HTTP local à des largeurs ordinateur et smartphone, ainsi que les interactions principales.
- Vérifier que les fichiers de mise à jour protégés restent identiques aux versions de départ.
- Ne pas déployer publiquement sans validation explicite.

## Génération et publication

- Depuis la racine du site, lancer `python tools/generate_theme_catalog.py` pour mettre à jour `data/themes.json` depuis `include/factory_theme_data.h`, puis `python tools/generate_weather_examples.py` pour mettre à jour `data/weather-examples.json` depuis les sources météo 3.9.0. Le dépôt principal stable est utilisé en lecture seule.
- Modifier le guide dans `guide/index.html` et `guide/guide.css`; générer le PDF en imprimant depuis un navigateur au format A5 sur deux pages. `python tools/generate_guide_qr.py` régénère `guide/site-qr.svg`. Après changement, contrôler le PDF, ses liens et le décodage du QR à partir d’un rendu raster.
- Avant publication, vérifier navigation/liens, ordinateur et smartphone, fichiers protégés, contenu du staging et `git diff --cached`. Site public : `https://ccachin.github.io/wordclock/`.
- Après accord, ajouter uniquement les fichiers éditoriaux nécessaires, créer un commit sur `gh-pages`, puis pousser `git push origin gh-pages`. Ne jamais modifier `main`, `develop` ou les tags.
- Fichiers indispensables au système de mise à jour : `catalog.json`, `releases/**`, `.gitattributes` (préserve les octets des artefacts) et `.nojekyll` (configuration de publication Pages). Ils doivent rester strictement intacts dans les changements du site.
