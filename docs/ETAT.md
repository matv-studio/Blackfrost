# État

Mis à jour le 27/12/2026.

- Plugin 1.0.1 et thème 1.1.0 : codés, essais de bout en bout passés sur un Jellyfin 12.4 de test (ordinateur, TV, téléphone).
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
- Deux familles de cartes : accueil et recherche (`.material-icons`, classes `playstatebutton-icon-played` et `ratingbutton-icon-withrating`), pages Films et Séries (MUI, `svg[data-testid]`, état actif = `MuiSvgIcon-colorError`, rouge). Toute règle sur les boutons des cartes doit viser les deux.
- Calques d'une carte : `.cardScalable::before` = cœur, `.cardPadder::after` = coche, `.cardScalable::after` = « Nouveau ».
- Essais « épisode suivant » : il faut deux épisodes à la suite de 10 min ou plus, H.264 yuv420p, sinon ils sont sautés.

## Reste à faire (27/12/2026)
- Thème 1.1.0 publié le 27/12/2026 ; style des boutons validé (accents clairs : D31). Carrés noirs : contournement (D32) à confirmer par l'utilisateur sur Jellyfin Desktop. Page « Demander un contenu » : maquettes à valider.
- Page « Demander un contenu » : maison, sans Seerr, recherche par le fournisseur TMDB intégré à Jellyfin (`IProviderManager.GetRemoteSearchResults`, sans clé). Maquettes faites (canevas, page « Demandes »), à valider. Nouvelle version du plugin.
- Carrés noirs de Jellyfin Desktop : non résolus, hors de portée du thème ; essai de Jellium Desktop proposé.
- Barres dessinées par le thème : à confirmer par l'utilisateur dans Jellyfin Desktop.
- Après le passage à « Tout le serveur » : retirer l'ancien CSS, les 3 scripts, puis JavaScript Injector.
