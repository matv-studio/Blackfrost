# État

Mis à jour le 29/12/2026.

- Publié le 29/12/2026 : thème 1.3.4 (D40, moteurs anciens).
- Publié le 28/12/2026 : thème 1.3.3 (D39).
- Publiés le 27/12/2026 : plugin 1.2.0 et thème 1.3.0 (D35).
- Publié le 27/12/2026 : thème 1.3.2 (D38).
- Publié le 27/12/2026 : thème 1.3.1 (D36).
- Publiés le 27/12/2026 : plugin 1.1.0 et thème 1.2.0 (page « Demander un contenu », D33), codés, essais de bout en bout passés sur un Jellyfin 12.4 de test (ordinateur, TV, téléphone).
- Mise à jour du thème 1.0.0 vers 1.0.1 vérifiée depuis le vrai dépôt GitHub.
- Installé sur le serveur de l'utilisateur en « Seulement moi » le 26/12/2026 (plugin 1.0.0).

## Pièges
- Le dépôt doit être public pour que les serveurs lisent les mises à jour.
- Une copie antérieure du thème (CSS personnalisé + JavaScript Injector) est neutralisée par le chargeur, mais reste à retirer une fois Blackfrost actif pour tous.
- La feuille de style ne s'applique pas au tableau de bord, comme le CSS personnalisé de Jellyfin.

- Jellyfin Desktop : pas de fenêtre de choix de fichier, pas de raccourci de rechargement. La page de réglages accepte glisser et coller, et remplace d'elle-même un chargeur périmé.
- Moteurs anciens (Jellyfin Media Player, Chromium 83) : règles d'écriture en D40, contrôlées par `tools/theme.py`.
- Rejouer la suite sur un serveur d'essai déjà utilisé : supprimer d'abord les thèmes 9.x gardés dans `themes/` et vider `ThemeId`, sinon l'ancien thème est servi.
- `link.disabled` posé pendant le chargement de la feuille n'est pas fiable (Chromium) : le chargeur utilise `media="not all"`.

## Prochaines étapes
1. Installation en « Seulement moi », puis « Tout le serveur ».
2. Confirmer l'effet de D7.

- Piège : enregistrer, relancer `tools/theme.py --check`, et seulement ensuite pousser, dans un script qui s'arrête à la première erreur (`set -e`). Le contrôle compare au dernier enregistrement : une version par enregistrement qui touche `theme/`.
- Deux familles de cartes : accueil et recherche (`.material-icons`, classes `playstatebutton-icon-played` et `ratingbutton-icon-withrating`), pages Films et Séries (MUI, `svg[data-testid]`, état actif = `MuiSvgIcon-colorError`, rouge). Toute règle sur les boutons des cartes doit viser les deux.
- Calques d'une carte : `.cardScalable::before` = cœur, `.cardPadder::after` = coche, `.cardScalable::after` = « Nouveau ».
- Essais « épisode suivant » : il faut deux épisodes à la suite de 10 min ou plus, H.264 yuv420p, sinon ils sont sautés.

## Reste à faire (27/12/2026)
- Thème 1.1.0 publié le 27/12/2026 ; style des boutons validé (accents clairs : D31). Carrés noirs : contournement (D32) à confirmer par l'utilisateur sur Jellyfin Desktop. 
- Page « Demander un contenu » : publiée (D33) ; à vérifier sur le serveur de l'utilisateur. Essais avec le vrai TMDB : le Jellyfin de test a besoin du réseau.
- Carrés noirs de Jellyfin Desktop : contournement publié (D32), étendu (D34) ; retour de l'utilisateur attendu.
- Barres dessinées par le thème : à confirmer par l'utilisateur dans Jellyfin Desktop.
- Après le passage à « Tout le serveur » : retirer l'ancien CSS, les 3 scripts, puis JavaScript Injector.

## Serveur d'essai (à refaire si le conteneur a changé)
- Jellyfin 12.4 portable (repo.jellyfin.org), jellyfin-ffmpeg portable (celui du système ne suffit pas), comptes `tester` (administrateur) et `viewer`.
- Serveur et bibliothèques en anglais, 14 films dont Dune et Arrival, 6 séries dont The Office (2005) avec seulement S02E01 et S02E02, quelques lectures commencées.
- Réglages › Langues : `fr,es`, puis lancer la tâche « Traduire titres et résumés ».
