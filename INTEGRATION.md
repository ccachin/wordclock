# Intégrer la documentation

Copier `README.md` et le contenu de `docs/` à la racine du dépôt local, dans `v3-development`. Fusionner le dossier `docs/` sans supprimer les fichiers techniques existants. Ne pas copier ce fichier d'intégration si inutile.

```powershell
git switch v3-development
git status --short
# Copier les fichiers depuis le ZIP extrait, puis vérifier :
git add README.md docs/index.md docs/quick-start.md docs/user-guide.md docs/hardware.md docs/updates.md docs/troubleshooting.md docs/assets
git diff --cached --stat
git diff --cached --check
git commit -m "docs: add illustrated Wordclock user and developer guides"
git push origin v3-development
```

Ne pas changer la branche par défaut ni publier sur `gh-pages` avant revue. Les guides utilisent des liens relatifs GitHub ; une adaptation de navigation sera nécessaire si une publication autonome sur GitHub Pages est souhaitée. Ne pas écraser le catalogue des releases sur `gh-pages`.

## Compléter avec des visuels réels

Les SVG sont des illustrations vectorielles originales fondées sur le code, pas des captures ni des photos. Pour la version publique finale, ajouter dans `docs/assets/` : `photo-wordclock.webp` (horloge allumée avec halo), `capture-accueil.webp`, `capture-themes.webp`, `capture-reglages.webp`, `capture-mise-a-jour.webp` (aucun mot de passe visible), et éventuellement un GIF des thèmes. Capturer de préférence à largeur mobile et ordinateur, masquer IP/SSID/identifiants, et vérifier les libellés. Remplacer ou compléter les illustrations avec des liens Markdown relatifs.

Points à vérifier sur matériel : première installation réelle, procédure de récupération, comportement exact des modes automatiques, alimentation et câblage. La documentation correspond à la branche distante 3.6.5-dev, commit 7f32102d7d565e54969e1e3b45fb79e8c4966698. Aucun fichier distant n'a été modifié.
