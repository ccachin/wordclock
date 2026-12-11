# Dépannage

[Retour au mode d'emploi](user-guide.md)

| Symptôme | Vérifications et actions |
|---|---|
| L'adresse `wordclock.local` ne répond pas | Vérifier que les appareils sont sur le même réseau, désactiver temporairement un VPN si nécessaire, essayer l'IP locale. |
| Réseau Wi-Fi indisponible | Rejoindre `Wordclock-…`, ouvrir `http://192.168.4.1/`. Le point d'accès peut apparaître après environ 30 secondes avec un réseau enregistré mais inaccessible. |
| Heure incorrecte | Vérifier le fuseau horaire et synchroniser depuis le téléphone ou Internet. |
| Horloge éteinte | Vérifier alimentation, commande d'arrêt, luminosité et mode nuit ; ne pas ouvrir un appareil sous tension. |
| Halo éteint | Vérifier la luminosité arrière, le thème et le mode nuit. |
| Ambiance différente du thème | Vérifier l'affichage effectif, les programmations, la météo et le mode nuit. |
| Météo non actualisée | Vérifier Internet, coordonnées et état météo ; hors ligne, les données sont masquées et l’actualisation est désactivée. |
| Mise à jour interrompue | Ne pas débrancher pendant l'activation ; vérifier les versions et le diagnostic avant toute nouvelle tentative. |
| Interface web inutilisable | Essayer la page locale `/recovery`, puis contacter le mainteneur. |
| Mot de passe administrateur oublié | Contacter le mainteneur ; ne pas tenter une réinitialisation destructive sans procédure validée. |

## Configuration Wi-Fi

La page « Configuration envoyée » confirme l’envoi des identifiants, pas la réussite de la connexion. Attendre la coche verte sur la matrice avant de fermer la page et de rejoindre le réseau domestique. Le portail isolé provoque deux redémarrages volontaires. Si la connexion échoue, réessayer depuis le portail s’il est encore accessible, sinon rejoindre le réseau direct et relancer la configuration. Le symbole Wi-Fi bleu pulsant indique que l’accès direct est prêt, et non un démarrage bloqué.

## Signaler un problème

Dans **Réglages → Système → Informations système**, utiliser **Copier le diagnostic**. Avant de le partager, supprimer les informations personnelles, adresses réseau et identifiants éventuels. Indiquer le symptôme, les versions, les étapes de reproduction et les modes actifs. Le [suivi des problèmes GitHub](https://github.com/ccachin/wordclock/issues) est accessible publiquement.

### Météo et aperçu (3.10.0)

Si le thème reste inchangé, vérifier l’état de `/api/weather`, la connexion Internet, l’intensité, la zone choisie et les programmations et les limites lumineuses du mode nuit. Le diagnostic historique `d1_weather_diag` désactive la récupération normale ; utiliser le firmware normal ou `d1_weather_anim_diag` pour les essais d’animation. Si l’aperçu ne suit pas les LED, vérifier la version de l’interface et actualiser la page (Ctrl+F5). La simulation dans les réglages météo est locale : elle ne change pas la condition réelle. Si une personnalisation ne s’applique pas, attendre la confirmation de sauvegarde, puis utiliser **Réessayer / enregistrer maintenant** si nécessaire. Le bouton de restauration apparaît pour les thèmes personnalisés. Après désactivation de la météo, vérifier les autres modes prioritaires si le thème habituel ne revient pas.


### Recherche et affichage météo (3.11.0)

Si aucune suggestion n’apparaît après trois caractères, vérifier l’accès Internet du téléphone ou de l’ordinateur. Utiliser le nom d’une commune voisine ou les coordonnées dans les réglages avancés. Si la localisation est enregistrée mais que la température reste indisponible, vérifier la connexion Internet de l’horloge. Les prévisions peuvent manquer lorsque la mémoire libre est insuffisante ; consulter les informations système et les diagnostics série. Vérifier séparément l’activation de l’affichage météo et celle de l’éclairage. Utiliser un firmware et une interface de versions compatibles ; pour cette release, installer les deux composants 3.11.2.
