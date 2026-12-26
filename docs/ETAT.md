# État

Mis à jour le 26/12/2026.

- Plugin 1.0.1 et thème 1.0.7 : codés, essais de bout en bout passés sur un Jellyfin 12.4 de test (ordinateur, TV, téléphone).
- Mise à jour du thème 1.0.0 vers 1.0.1 vérifiée depuis le vrai dépôt GitHub.
- Installé sur le serveur de l'utilisateur en « Seulement moi » le 26/12/2026 (plugin 1.0.0).

## Pièges
- Le dépôt doit être public pour que les serveurs lisent les mises à jour.
- Une copie antérieure du thème (CSS personnalisé + JavaScript Injector) est neutralisée par le chargeur, mais reste à retirer une fois Blackfrost actif pour tous.
- La feuille de style ne s'applique pas au tableau de bord, comme le CSS personnalisé de Jellyfin.

- Jellyfin Desktop : pas de fenêtre de choix de fichier, pas de raccourci de rechargement. La page de réglages accepte glisser et coller, et remplace d'elle-même un chargeur périmé.
- `link.disabled` posé pendant le chargement de la feuille n'est pas fiable (Chromium) : le chargeur utilise `media="not all"`.

## Prochaines étapes
1. Installation en « Seulement moi », puis « Tout le serveur ».
2. Confirmer l'effet de D7.

- Piège : enregistrer, relancer `tools/theme.py --check`, et seulement ensuite pousser, dans un script qui s'arrête à la première erreur (`set -e`). Le contrôle compare au dernier enregistrement : une version par enregistrement qui touche `theme/`.
