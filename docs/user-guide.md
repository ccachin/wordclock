# Wordclock — Mode d'emploi

![Wordclock](assets/wordclock.svg)

Guide correspondant à la version 3.11.2.

[Première installation](quick-start.md) · [Dépannage](troubleshooting.md) · [Accueil du projet](../README.md)

## Lire l'heure

Les mots indiquent l'heure au dernier multiple de cinq minutes. Les quatre étoiles en bas indiquent chacune une minute supplémentaire. Par exemple, « IL EST TROIS HEURES ET QUART » avec deux étoiles allumées correspond à 3 h 17 (ou 15 h 17).

![Lecture de l'heure et éclairages](assets/read-time.svg)

## Se déplacer dans l'interface

![Carte des menus](assets/navigation.svg)

Ouvrir l'adresse locale de l'horloge depuis un navigateur sur le même réseau. Le mode sombre est utilisé par défaut si aucune préférence n’est enregistrée. Le bouton **Mode sombre** modifie l'apparence de l'interface, pas l'éclairage réel de l'horloge.

## Icônes de la façade et accès direct

| Signal | Signification |
|---|---|
| Wi-Fi bleu progressif | Recherche du réseau domestique |
| Wi-Fi bleu pulsant | Accès direct disponible |
| Wi-Fi bleu fixe | Portail Wordclock-Setup ouvert |
| Coche verte | Connexion effective réussie |
| Horloge orange | Attente de synchronisation de l’heure |

Une fois l’heure valide, l’affichage habituel reprend, même sans Wi-Fi domestique. En accès direct, l’accueil propose **Configurer le Wi-Fi** ou **Continuer sans Wi-Fi**. Après le choix manuel, **Options de connexion** permet de rouvrir ces choix. Voir le [démarrage rapide](quick-start.md) pour le parcours de connexion.

## Accueil : modifier l'ambiance

L'aperçu **Affichage actuel** représente le rendu de l'horloge et son mode effectif. Un mode automatique peut donc afficher une ambiance différente du thème choisi manuellement.

- **Luminosité** : régler l'intensité générale ou éteindre l'horloge. Les curseurs avant et arrière ajustent chaque zone séparément.
- **Météo locale** : retrouver le lieu sélectionné, les conditions actuelles et quatre jours de prévisions lorsque les informations sont activées. Le bouton d’éclairage météo est indépendant.

## Thèmes

Ouvrir **Thèmes** et choisir une ambiance de la bibliothèque intégrée. Les vignettes montrent un aperçu indicatif de la façade et du halo ; leur rythme peut différer du rendu réel. Le thème sélectionné peut être temporairement remplacé par une programmation ou le mode météo. Le mode nuit adapte la lumière de l’ambiance active sans la remplacer. La bibliothèque comporte 14 ambiances : Intemporel, Océan, Crépuscule, Forêt, Aurore, Zen, Cosmos, Prisme, Braise, Porcelaine, Éclipse, Néon, Tempo et Horlogerie.

Ouvrir **Personnaliser le thème choisi** pour modifier les couleurs, l’harmonie, les animations avant/arrière, le fondu et les effets ponctuels. Les changements sont appliqués et sauvegardés automatiquement après une courte pause (environ 650 ms avant l’envoi). Attendre la confirmation « Thème enregistré ». **Réessayer / enregistrer maintenant** permet de relancer ou d’envoyer immédiatement la sauvegarde ; **Annuler** abandonne uniquement les changements encore en attente. **Rétablir les paramètres par défaut** apparaît pour un thème personnalisé et restaure uniquement cette ambiance, après confirmation. Dans Système, **Rétablir tous les thèmes d’origine** efface toutes les personnalisations sans modifier les luminosités ni les horaires. Chaque ambiance possède une seule personnalisation ; l’importation de thèmes et l’ancien catalogue personnalisé ont été retirés. Les anciennes personnalisations de la génération précédente ne sont pas conservées automatiquement.

![Exemples de palettes, non représentatifs du catalogue exact](assets/palettes.svg)

## Réglages : Général et Apparence

**Général** permet de modifier le nom, le fuseau horaire, l'heure et la date, le réseau Wi-Fi et les raccourcis d'accès. Pour régler l'heure sans Internet, synchroniser avec le téléphone ou appliquer une date et une heure locales manuellement. Une connexion Internet ultérieure peut remplacer le réglage manuel par l'heure réseau.

**Apparence** : choisir la couleur réelle de la façade pour rendre les aperçus plus fidèles. Ce paramètre ne modifie pas le matériau de l'horloge. Le fondu entre thèmes se règle dans l’éditeur du thème.

## Mode nuit

Dans **Réglages → Mode nuit**, activer la fonction, saisir les heures de début et de fin, puis sélectionner le comportement : luminosité réduite, heure uniquement ou extinction complète. Pour les deux premiers modes, choisir une luminosité maximale confortable. Les couleurs et animations continues restent actives sous ce plafond ; « heure uniquement » éteint le halo et « extinction complète » éteint les deux faces. Les signaux lumineux ponctuels restent suspendus. Le passage entre jour et nuit dure 5 secondes, sans réglage supplémentaire. Les horaires sont enregistrés automatiquement après avoir quitté les champs horaires ou validé avec Entrée ; attendre la confirmation de sauvegarde.

![Exemple d'horaire nocturne](assets/night.svg)

## Animations

Dans **Thèmes → Personnaliser le thème choisi → Mouvements des lettres et effets horaires**, activer les effets si souhaité. Choisir la transition des mots (fondu, balayage, Matrix, apparition progressive, explosion, dissolution, vague diagonale, scanner, étincelles ou onde circulaire). Régler aussi la palette horaire et le signal lumineux à l’heure pleine. Les options de durée et d'intensité concernent les effets prévus par l'interface. **Rejouer l'aperçu** simule localement l'effet ; **Tester** le joue sur l’horloge après enregistrement des réglages. Attendre la confirmation de sauvegarde automatique avant de tester.

## Programmation

Dans **Réglages → Programmation**, sélectionner **Ajouter une programmation**. Choisir une action (changer de thème, limiter la luminosité, jouer une animation), une heure ou une plage selon l'action, les jours et éventuellement une date particulière. Enregistrer. Exemple : limiter la luminosité à 25 % de 20 h à 22 h les jours de semaine. Les modes automatiques peuvent se superposer ; le mode nuit limite la lumière de l’ambiance sélectionnée et l’arrêt manuel reste prioritaire.

## Météo (option facultative)

Dans **Réglages → Météo → Localisation**, saisir au moins trois caractères du nom d’une ville, d’un village ou d’un code postal. Les résultats apparaissent automatiquement. Sélectionner le lieu correspondant à sa région et à son pays : il est enregistré immédiatement dans l’horloge, sans bouton de validation supplémentaire. Lors d’une première sélection, les informations météo sont activées sur l’accueil, mais l’éclairage reste indépendant.

- **Afficher la météo sur l’accueil** : présenter le lieu, la température et les conditions actuelles, ainsi que les températures minimales et maximales des quatre jours de prévisions disponibles.
- **Adapter l’éclairage à la météo** : activer les animations météo de la Wordclock. Choisir la zone, le mélange et les conditions actuelles ou la prévision à environ une heure. Ce choix ne modifie pas les conditions actuelles affichées sur l’accueil.
- **Simulation** : essayer les animations sans changer la météo réelle.
- **Réglages avancés** : utiliser les coordonnées manuelles si la recherche de ville n’est pas disponible.

Les réglages sont enregistrés automatiquement ; une confirmation est affichée. En cas d’erreur, utiliser **Réessayer l’enregistrement**. **Actualiser les données** demande une nouvelle récupération. Hors ligne, les données météo sont masquées sur l’accueil et dans les réglages, et l’actualisation est désactivée. La localisation, les préférences et la simulation restent disponibles. En ligne, les données peuvent être temporairement indisponibles ; l’accueil indique leur âge. Les deux réglages météo peuvent être désactivés pour arrêter la récupération des données. Désactiver uniquement l’éclairage rétablit le thème habituel, sous réserve du mode nuit et des programmations prioritaires. Internet est nécessaire pour la recherche de ville (sur l’appareil qui consulte l’interface) et la récupération des données (sur l’horloge). Les coordonnées sont transmises à Open-Meteo via HTTP non chiffré.

## Système et mises à jour

Dans **Réglages → Système**, consulter les versions, rechercher une mise à jour ou afficher les informations système. Les mises à jour officielles compatibles sont installables sans mot de passe ; les opérations de maintenance manuelle restent protégées par le mot de passe administrateur. Les versions expérimentales peuvent contenir des erreurs ; ne pas changer de canal sans comprendre les risques. Ne pas couper l'alimentation pendant une installation. Voir [Mises à jour](updates.md).

Le redémarrage ne réinitialise pas les données. **Réinitialiser les réglages** restaure les réglages d'éclairage ; **Restaurer les paramètres d'usine** efface les données personnelles et nécessite une nouvelle configuration. Ne pas utiliser cette dernière commande pour résoudre un simple problème de connexion sans avoir tenté les autres solutions.

## Utilisation hors ligne

L'horloge peut continuer à afficher une heure déjà synchronisée même si Internet disparaît. Si le réseau Wi-Fi est inaccessible, rejoindre son point d'accès direct `Wordclock-…` et ouvrir `http://192.168.4.1/`. Une coupure d'alimentation fait perdre l'heure valide en l'absence de RTC : resynchroniser depuis le téléphone après un démarrage hors ligne.

### Nouvelles animations (3.10.0)

| Condition | Halo arrière |
|---|---|
| Soleil | Lumière chaude stable |
| Nuages | Masses lumineuses mobiles |
| Pluie | Gouttes bleues descendantes |
| Orage | Violet et éclairs blancs irréguliers, parfois suivis d’une réplique |
| Neige | Flocons blancs plus lents |
| Brouillard | Respiration diffuse historique |
| Nuit dégagée | Bleu profond stable |

La façade varie discrètement pour les cinq premières conditions, sans allumer de lettres supplémentaires. Les réglages météo existants (zone et intensité) restent applicables. L’aperçu en direct de l’accueil représente les 20 LED arrière individuellement. Le halo diffus, sans bordure nette, reste une représentation indicative de la diffusion sur le mur ; les éclairs très courts peuvent être restitués sous forme d’un pic mémorisé. Les flashs peuvent gêner les personnes photosensibles : désactiver les animations ou le mode météo si nécessaire.
