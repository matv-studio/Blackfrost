# Décisions

## D1 - Un seul plugin, thème et langues (26/12/2026)
Un seul élément à installer. Les réglages et traductions de l'ancien plugin de langues sont repris au premier démarrage ; rien de l'ancien n'est supprimé.

## D2 - Le thème est lu sur la branche main (26/12/2026)
Choix de l'utilisateur, plutôt que des versions publiées. Contrepartie : une erreur poussée part chez tous. Garde-fous : seule une version plus haute est installée, la branche est résolue en un commit puis chaque fichier est lu à ce commit, les empreintes SHA-256 sont vérifiées, les versions précédentes restent sur le serveur. Les empreintes protègent d'un téléchargement incomplet, pas d'un compte GitHub compromis.

## D3 - Revenir à une version (26/12/2026)
Après un retour arrière, la mise à jour de nuit ignore la version quittée et attend la suivante.

## D4 - La page de réglages fait partie du thème (26/12/2026)
Le plugin garde les réglages comme un objet JSON sans en connaître le contenu : un nouveau réglage arrive avec le thème, sans réinstaller le plugin.

## D5 - Désactivé à l'installation, puis « Seulement moi » (26/12/2026)
Le thème touche tous les utilisateurs du serveur : l'administrateur l'essaie d'abord sur son compte.

## D6 - Icônes dessinées, pas en police (26/12/2026)
La police d'icônes plaçait les glyphes 1 à 1,5 px trop haut dans les ronds. Des formes en masque SVG tombent au centre à tous les zooms.

## D7 - Menus sans fondu ni voile dans Jellyfin Desktop (26/12/2026)
Essai contre les carrés noirs de Qt WebEngine sur NVIDIA (QTBUG-129721, QTBUG-127911). Actif par défaut, réglable. En suspens : effet à confirmer sur une machine touchée.

## D8 - Catalogue du plugin sur main (26/12/2026)
`manifest.json` et les paquets (`packages/`) sont dans le dépôt, sur `main` : installation et mises à jour par le gestionnaire de plugins de Jellyfin, sans commande sur le serveur. Une version listée n'est jamais repaquetée. Contrepartie : le dépôt grossit d'environ 180 Ko par version.

## D9 - L'adresse du chargeur change avec les réglages (26/12/2026)
Cloudflare (Browser Cache TTL, 4 h) remplace le `no-cache` du serveur par `max-age=14400` sur les fichiers `.js` : le navigateur gardait `boot.js`, donc d'anciens réglages. index.html, lui, n'est jamais gardé : il porte maintenant `boot.js?v=<empreinte des réglages, du thème et du plugin>`.

## D10 - Plus de quatre éléments en haut (26/12/2026)
Accueil et Favoris passent en icône seule, avec leur nom au survol. La recherche compte dans les quatre, l'heure non (elle est hors de la barre).

## D11 - Rangées en défilement natif (26/12/2026)
Avec une souris, Jellyfin déplace ses rangées lui-même : jamais de barre, toujours ses flèches. Le chargeur répond « non » à sa question `(pointer: fine)`, qu'il ne pose que pour ça ; le réglage « Barres de défilement » décide alors seul, partout pareil. Les flèches avancent d'un titre par clic (demande de l'utilisateur), les clics rapides s'additionnent.

## D12 - « Affichage sans effets » remplace « Menus sans fondu ni voile » (26/12/2026)
D7 ne suffisait pas : capture de l'utilisateur avec des carrés sur une carte survolée, option active. L'option coupe aussi le zoom, les fondus et les calques des cartes. En suspens : effet à confirmer ; la cause reste dans Qt. Essais sur le PC de l'utilisateur : `QSG_RENDER_LOOP=basic` (JD-test-5) sans effet, comme JD-test-1 et 2 ; seul l'affichage sans carte graphique (JD-test-3) les supprime, trop lent.

## D13 - Bouton lecture en bas à gauche (26/12/2026)
Demande de l'utilisateur. Bas aligné sur le bas des autres boutons, moitié plus grand qu'eux (sa demande, après un essai à leur taille) ; « Au centre » reste un choix.

## D14 - « Affichage sans effets » ne s'était jamais activé (26/12/2026)
Vu par l'utilisateur. Jellyfin Desktop s'annonce `JellyfinDesktop/…`, en un mot ; le thème cherchait « Jellyfin Desktop » ou `QtWebEngine`. Les constats « sans effet sur les carrés » de D7 et D12 ne valent donc rien : l'option n'a pas été essayée avant le thème 1.0.6. L'essai de bout en bout posait la classe lui-même et ne pouvait pas le voir ; il ouvre maintenant une session avec la vraie signature de l'application. L'option coupe désormais tous les effets (transitions, animations, flous, zooms, assombrissement au défilement), sauf les indicateurs de chargement. La carte survolée reçoit un contour de 1 px à la couleur d'accent. Un halo a été essayé, puis retiré (choix de l'utilisateur ; parti par erreur dans la 1.0.6, retiré dans la 1.0.7) : pas de risque inutile tant que l'effet sur les carrés noirs n'est pas confirmé.

## D15 - Titre du panneau d'accueil entier (26/12/2026)
Demande de l'utilisateur. Le titre prend autant de lignes que la place le permet, puis une taille plus petite, et n'est coupé qu'en dernier recours.

## D16 - Ne jamais retirer l'animation du lecteur (26/12/2026)
Jellyfin attend la fin de l'animation d'ouverture de `.videoPlayerContainer` pour lancer le film. La règle « aucune animation » (écran TV, ou effets d'animation coupés dans le système) la supprimait : le film ne démarrait pas. Les vraies TV étaient épargnées, Jellyfin n'y anime pas. Déjà présent dans l'ancien thème. Une règle générale raccourcit (1 ms), elle ne supprime pas.

## D17 - Survol des menus (26/12/2026)
Demande de l'utilisateur. La ligne survolée reste à 6 px des bords et son arrondi suit celui du menu : menus de Jellyfin, tri, vue, filtres.

## D18 - Effets par défaut, plus rapides (26/12/2026)
« Affichage sans effets » a enfin été essayé (1.0.7) : les carrés restent, et l'utilisateur les a aussi sur une RTX 4090. Les effets du thème ne sont donc pas en cause ; ils reviennent par défaut, l'option reste. Réglage renommé `calm` : l'ancien `flat: true`, enregistré sur le serveur, est ignoré. Durées divisées par 1,5 (demande : « 50 % plus rapide »), mouvements d'ambiance exclus.
Cause probable, lue dans Qt 6.9 (`wgl_helper.cpp`) : l'image de Chromium est copiée (`CopyResource`) puis confiée à OpenGL sans attendre que la carte ait fini. Les captures montrent un mélange de l'ancienne et de la nouvelle image, par blocs de 16 px. Non prouvé : il faudrait une version de Qt modifiée.

## D19 - Titre du panneau jusqu'à 65 % de la fenêtre (26/12/2026)
Demande de l'utilisateur. Bord droit du titre à 65 % ; les deux derniers mots d'un long titre restent ensemble (`text-wrap: pretty` n'agit pas dans une boîte à lignes limitées).

## D20 - « Effets réduits », avec le halo (26/12/2026)
Demande de l'utilisateur. L'option ne sert plus à éviter les carrés noirs : elle change de nom, et le halo à la couleur d'accent (contour 1 px, demi-intensité) revient sur la carte survolée.
