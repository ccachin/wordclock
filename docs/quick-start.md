# Démarrage rapide

[Accueil du projet](../README.md) · [Mode d'emploi complet](user-guide.md)

![Parcours de première connexion](assets/setup.svg)

## 1. Allumer la Wordclock

Brancher son alimentation prévue par le fabricant. Attendre le démarrage. Sur une horloge déjà configurée, connecter le téléphone ou l'ordinateur au même réseau Wi-Fi et ouvrir `http://wordclock.local`.

## 2. Accéder à l’horloge sans réseau domestique

Lorsque le symbole Wi-Fi bleu pulse, rejoindre `Wordclock-XXXXXX` (six caractères propres à l’horloge). Le mot de passe partagé est `Wordclock123`. Ouvrir `http://192.168.4.1/`. Le téléphone peut signaler l’absence d’Internet : rester connecté à ce réseau local. Utiliser cet accès uniquement dans un environnement de confiance.

L’accueil propose deux choix :

- **Configurer le Wi-Fi** : autoriser l’ouverture du portail (mot de passe administrateur si configuré). L’horloge redémarre ; rejoindre `Wordclock-Setup` avec le même mot de passe, puis ouvrir `http://192.168.4.1/`. Choisir un réseau 2,4 GHz et saisir ses identifiants. La page « Configuration envoyée » ne garantit pas encore la connexion. Attendre la coche verte sur la façade, fermer la page, rejoindre le réseau domestique et ouvrir `http://wordclock.local`. En cas d’échec, revenir au portail si disponible et réessayer.
- **Continuer sans Wi-Fi** : régler l’heure depuis l’appareil ou manuellement. L’heure et les ambiances restent utilisables ; la météo et les mises à jour en ligne ne sont pas disponibles. Le bouton **Options de connexion** permet de revenir au choix initial. Après une coupure électrique, régler à nouveau l’heure si Internet reste indisponible.

Si `wordclock.local` ne répond pas, utiliser l’adresse IP locale de l’horloge.

## 3. Configurer l'horloge

L'assistant propose quatre étapes : nom, fuseau horaire, couleur réelle de la façade (pour les aperçus), puis confirmation. Choisir le fuseau correspondant à son lieu de résidence. L'heure se synchronise normalement par Internet ; sinon, dans **Réglages → Général → Heure et date**, choisir **Synchroniser avec cet appareil**.

## 4. Choisir une ambiance

Dans **Thèmes**, sélectionner un thème. Dans **Accueil**, régler la luminosité globale et les intensités avant/arrière. Pour retrouver facilement l'interface, utiliser **Réglages → Général → Accéder à mon horloge → Ajouter l'application à l'écran d'accueil** et suivre les instructions adaptées au téléphone.

[En cas de problème](troubleshooting.md)
