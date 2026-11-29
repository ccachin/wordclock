# Sécurité et limites

[Retour](README.md)

Les mises à jour officielles compatibles depuis la 3.8.0 utilisent une autorisation RSA signée, vérifiée sur l’horloge. Le catalogue HTTPS est un index de découverte, non une racine de confiance. Des tickets à usage unique et des capacités de session autorisent les transferts. Le contrôle de version refuse les versions installées ou antérieures sur le parcours officiel. Le firmware est installé avant le web ; le stockage web utilise deux slots et le retour au slot précédent reste une opération administrateur.

La clé publique épinglée est `include/firmware_signing_key.h`. La clé privée officielle reste hors du dépôt. Les fichiers locaux `include/ota_config.h` et `include/web_update_config.h` ne doivent pas être publiés. Ne jamais distribuer un build de migration ou de diagnostic.

Limites : HTTP local non chiffré ; réseau local de confiance indispensable. L’installation officielle peut être initiée depuis ce réseau sans mot de passe pour une release acceptée. Le canal expérimental requiert un choix explicite et un firmware de développement. Pas de rollback A/B du firmware ni de garantie de récupération après coupure pendant son activation. Le mot de passe de point d’accès provisoire et le provisionnement administrateur méritent une revue avant distribution stable ; les coordonnées météo sont transmises via HTTP. Pas de preuve de résistance à toutes les interruptions ou attaques réseau. Les tests automatisés ne constituent pas un audit de sécurité.

Détails : [autorisation officielle](../archive/lot-official-updates.md), [session historique](../archive/firmware-session.md), [récupération utilisateur](../updates.md).
