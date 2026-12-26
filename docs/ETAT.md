# État

Mis à jour le 26/12/2026.

- Plugin 1.0.0 et thème 1.0.1 : codés, essais de bout en bout passés sur un Jellyfin 12.4 de test (ordinateur, TV, téléphone).
- Mise à jour du thème 1.0.0 vers 1.0.1 vérifiée depuis le vrai dépôt GitHub.
- Pas encore installé sur un vrai serveur.

## Pièges
- Le dépôt doit être public pour que les serveurs lisent les mises à jour.
- Une copie antérieure du thème (CSS personnalisé + JavaScript Injector) est neutralisée par le chargeur, mais reste à retirer une fois Blackfrost actif pour tous.
- La feuille de style ne s'applique pas au tableau de bord, comme le CSS personnalisé de Jellyfin.

## Prochaines étapes
1. Installation en « Seulement moi », puis « Tout le serveur ».
2. Dépôt d'extensions (manifest.json) pour installer depuis Jellyfin.
3. Confirmer l'effet de D7.
