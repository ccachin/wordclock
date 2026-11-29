# Contribuer à Wordclock

La branche de travail actuelle est `develop`. Créer une branche de travail depuis celle-ci, limiter les modifications à un objectif et ouvrir une pull request avec description, tests et éventuels risques. Le tag `v3.8.3-dev` conserve la référence qualifiée. `gh-pages` distribue les releases ; `legacy-v2` conserve l’historique matériel et logiciel. `main` est réservé aux versions stables.

- Installer les dépendances et lancer les [tests locaux](docs/developer/testing.md).
- Pour un changement d’affichage, vérifier le rendu avant/arrière, le mode nuit et la consommation mémoire.
- Ne jamais ajouter de mot de passe, clé privée, configuration locale, journal contenant des identifiants, ni binaire non prévu pour publication.
- Les rapports de développement historiques sont dans `docs/archive/`.
- Les publications signées se font manuellement ; GitHub Actions ne possède aucune clé privée officielle.

Signaler les problèmes avec les versions, le contexte et des étapes reproductibles. Masquer les données personnelles. Voir [provenance et licences](NOTICE.md) : vérifier les droits des contributions et ne pas introduire de code tiers sans licence compatible.
