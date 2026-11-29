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
- Ne pas supprimer de fichiers/branches, créer de commit, pousser ou publier sans accord explicite.
- Ne jamais écraser des modifications locales non examinées.

## Développement

- Privilégier HTML, CSS et JavaScript standards, sans dépendance lourde injustifiée.
- Garder le moteur de démonstration indépendant des API embarquées. Réutiliser les règles officielles plutôt que les réinventer.
- Générer le catalogue des ambiances depuis `include/factory_theme_data.h` avec `tools/generate_theme_catalog.py`; ne pas éditer à la main les paramètres générés.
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
