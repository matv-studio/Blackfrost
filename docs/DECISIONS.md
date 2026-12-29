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

## D21 - Coche et cœur dans l'angle, puis vers leur bouton (26/12/2026)
Demande de l'utilisateur. Une seule coche et un seul cœur : hors survol dans l'angle en bas à droite (coche puis cœur), au survol ils glissent vers leur bouton, qui prend le relais à l'arrivée. La coche en haut ne reste que là où la carte n'a pas ce bouton (téléphone, TV). Effets réduits : opacité du trait et du halo divisée par deux.

## D22 - Boutons semi-transparents (26/12/2026)
Demande de l'utilisateur : la couleur pleine ne lui plaît pas. `--bf-btn` : accent à 42 % sur un fond sombre à 60 %, texte blanc, anneau fin (`--bf-btn-ring`). Pas de flou, coûteux dans l'application. Restent pleins : barres de progression, cases cochées, focus des boutons de dialogue sur TV (seul repère à distance).

## D23 - Barres de défilement dessinées par le thème (26/12/2026)
Celles du moteur s'affichent dans Chromium mais pas dans Jellyfin Desktop (vu par l'utilisateur ; rien dans le code de l'application ne les masque, cause non trouvée). `.bf-bar` : page et rangées, glisser et clic. Les menus et fenêtres gardent celles du moteur.

## D24 - Ce qui suit l'accent (26/12/2026)
Comme Netflix et YouTube, la couleur est réservée à la progression, à la sélection et à l'action principale. S'y ajoutent : curseurs, chargement, champ en saisie, focus clavier. Hors accent : cœur (rouge) et coche (vert), qui portent un sens ; focus sur TV, blanc pour rester lisible à distance.

## D25 - Réglages de chacun (26/12/2026)
Maquettes validées par l'utilisateur. « Paramètres du thème » dans le menu du profil (page Paramètres sur TV). Gardés dans le navigateur ou l'app, par compte : `localStorage bf-user-<compte>`, seulement ce qui a été choisi, posé par-dessus la configuration du serveur au démarrage (`blackfrost-boot.js`). Une mise à jour ne peut donc pas les remplacer. Contrepartie : ils ne suivent pas le compte d'un appareil à l'autre. « Réglages du serveur » : administrateurs seulement ; « Réinitialiser » : tous. L'ancienne section « Thème » de Paramètres › Affichage disparaît (doublon), ses choix (`bf-prefs`) restent lus.
Barres : chacun montre ou cache des entrées, l'ordre reste celui du serveur, pour qu'une nouvelle bibliothèque trouve sa place.

## D26 - Portée de l'accent (26/12/2026)
Standard par défaut. Étendue (`html.bf-wide`) : boutons secondaires, « Nouveau », survols, icônes de menu, barres de défilement, sélection de texte, focus TV.

## D27 - Annonce sous le profil (26/12/2026)
Affichée jusqu'à la croix (ou jusqu'à l'ouverture des réglages), puis plus jamais pour ce compte, sur aucun appareil : marque dans `localStorage` et dans les préférences d'affichage du compte (enregistrement « blackfrost », séparé de ceux de Jellyfin). Pas sur TV : la télécommande n'atteint pas la croix. Pour une prochaine annonce, changer `NW.id`.

## D28 - Épisode suivant après 10 s (26/12/2026)
Jellyfin 12.4 n'a pas de réglage : l'encart arrive 30 à 40 s avant la fin (épisodes de 10 min ou plus), ou au début du générique si un segment « outro » va jusqu'au bout, puis attend la fin du fichier. Le thème compte 10 s (réglable) à partir de l'encart, sur le propre décompte de Jellyfin (une pause le suspend), puis presse « Lire maintenant ». Sans segment « outro », les 20 à 30 dernières secondes sont donc coupées ; « Masquer » les laisse voir. SyncPlay exclu : chaque membre presserait le bouton et sauterait un épisode. Applications natives (Android TV) : non concernées, elles n'utilisent pas l'interface web.

## D29 - Zoom vers le haut, titre au-dessus (27/12/2026)
Demande de l'utilisateur. Le point fixe du zoom passe à 92 % de la hauteur : l'affiche ne descend presque plus sur le titre (0,5 % au lieu de 3 %). Le titre est dessiné au-dessus du zoom, de l'ombre et du halo. L'annonce sous le profil se réduit à un titre et au chemin du menu, sans bouton.
Halo à la couleur d'accent dans tous les modes, plus seulement en effets réduits ; contour de 1 px qui s'efface vers le haut selon une courbe (fort au pied, nul avant les coins du haut). Place au-dessus des rangées portée à 32 px (×k) : l'affiche agrandie y était coupée.

## D30 - Voir l'affiche sous le pointeur (27/12/2026)
Demande de l'utilisateur. Voile noir ramené de 82 % sur 78 % de la hauteur à 58 % sur 48 %, arrêté au-dessus de la barre de progression ; les cartes voisines ne s'assombrissent plus. Le fond des petits boutons ronds est renforcé pour rester lisible sur une affiche blanche. Portée de l'accent masquée (et ignorée) quand l'accent est blanc ou gris. Style des boutons selon la couleur : propositions sur le canevas, page « Boutons », choix en attente.

## D31 - Rangées et lecteur (27/12/2026)
Demandes de l'utilisateur. Glisser avec le bouton tenu : au-delà de 6 px, la rangée suit puis glisse encore un peu ; l'appui long de Jellyfin (sélection) est annulé et le clic qui suit n'ouvre rien. Survol limité à l'affiche et au texte. Case de sélection placée dans le cadre de l'affiche (elle grandit avec) ; pendant une sélection, les affiches ne grandissent plus, pour que la case de Jellyfin et la nôtre coïncident. Halo décalé vers le bas et raccourci plutôt que masqué : un masque sur la rangée serait recalculé à chaque image dans l'application.
Lecteur : icônes dessinées en formes, comme les boutons des affiches. Boutons : style 1 (verre teinté) gardé, avec un éclaircissement pour les accents clairs et peu saturés (validé) : opacité de 42 à 88 %, texte sombre.

## D32 - Carrés noirs : redessiner après chaque changement (27/12/2026)
Enregistrement de l'utilisateur, fenêtre « Paramètres du thème » ouverte : l'image cassée reste 2,1 s puis 0,6 s sans aucun pixel changé, et le premier défilement la répare. Donc une image inachevée est montrée, puis plus rien ne redessine la page. Même défaut décrit ailleurs pour Qt WebEngine (problem-xyz/aion2-map-overlay, PR 77 : image affichée avant la fin du dessin par Chromium).
Contournement, Jellyfin Desktop seulement (`heal`, blackfrost.js) : un calque plein écran presque transparent, déplacé d'un pixel 5 fois dans les 0,85 s qui suivent chaque changement, puis masqué. Il oblige à redessiner toute la fenêtre quand tout est déjà prêt. Un carré peut encore apparaître un instant, mais ne reste plus. Non vérifiable ici (pas de carte NVIDIA) : à confirmer par l'utilisateur.
La fenêtre de réglages posait un calque invisible sur toute la page : plus de survol, donc plus rien pour redessiner. Retiré ; un clic à côté ferme la fenêtre.

## D33 - Demander un contenu (27/12/2026)
Maquettes validées par l'utilisateur. Maison, sans Seerr. Règles de l'utilisateur : série par saison avec un bouton « Toutes les saisons » ; tout le monde voit la liste ; chacun retire ou modifie sa demande. Ajout : un administrateur peut retirer n'importe quelle demande.
- Adresse `#/search?bf=request`, dessinée dans la page Recherche de Jellyfin : son routeur, le retour et la télécommande marchent sans rien refaire. `blackfrost-requests.js`, chargé seulement si le plugin annonce `req` (boot.js) : le thème reste compatible avec le plugin 1.0.
- TMDB : le client interne de Jellyfin (`TmdbClientManager`, sa clé, son cache), appelé par nom, arguments associés par nom de paramètre. L'API publique des fournisseurs ne donne ni le titre original, ni la popularité, ni les saisons.
- Une saison est « là » quand tous les épisodes déjà diffusés y sont (dernier épisode diffusé selon TMDB). Une saison incomplète reste demandable et reste dans la liste.
- Série déjà présente : demandable dès qu'une saison manque, même seulement annoncée (« Saison 3 à venir »). S'il n'en reste qu'une, elle est cochée d'avance.
- Films et séries ont des numéros TMDB séparés : la clé est toujours type + numéro.
- Doublons TMDB : même numéro IMDb (ou TheTVDB) = refus ; aucun numéro en commun mais même titre et année à un an près = question à la personne, jamais un refus, car deux œuvres différentes peuvent partager titre et année. Deux numéros IMDb connus et différents = deux œuvres.
- Le retrait automatique ne se fie qu'aux numéros, jamais au titre.
- Données : `requests.json` dans le dossier du plugin.
Mention et logo TMDB : ni l'un ni l'autre, décision de l'utilisateur (27/12/2026, projet personnel, non commercial). TMDB les demande dans sa FAQ, et le dépôt est public.

## D34 - Carrés noirs, suite (27/12/2026)
Le redessin (D32) couvrait déjà tout le thème dans Jellyfin Desktop. Ajoutés : l'arrivée des images posées en fond (affiches, panneau d'accueil), qui ne déclenche aucun événement dans la page, et les mouvements de la souris. Coupé pendant une lecture. Les fenêtres de la page des demandes n'ont pas de calque sur la page, sauf sur téléphone.

## D35 - Demandes : fiche, affichage, attribution (27/12/2026)
Demandes de l'utilisateur, codées sans maquette séparée (« on ajustera en cours »), à valider sur captures.
- Fiche d'un titre : `#/search?bf=request&t=movie-335984`, mêmes mesures que la fiche de Jellyfin. Un titre déjà présent ouvre la fiche de Jellyfin.
- Année entre parenthèses : filtre strict sur l'année affichée. Une parenthèse en cours de frappe est ignorée.
- Taille des cartes : colonnes et espaces de `card.scss` de Jellyfin, pour être à l'échelle des pages Films et Séries. « Vignettes » = image large, comme l'affichage du même nom dans Jellyfin.
- Pages : le réglage « titres par page » de Jellyfin (100 par défaut, 0 : tout sur une page).
- Attribution : clic droit sur la photo de profil (appui long au doigt, OK sur TV). La date reste ; deux demandes d'une même personne pour une série n'en font plus qu'une.
- Boutons et photos réduits de moitié sur les cartes ; la zone cliquable reste plus large que le dessin.
- Langue : celle choisie à la main pour l'appareil, sinon la langue d'affichage ; titres dans la langue du serveur si « Traduire aussi les titres » est coupé. Repli en anglais si TMDB n'a rien, ou un titre dans un autre alphabet.
- Quitter la page la remet sur la liste, sauf pour ouvrir un titre de la bibliothèque : son « retour » retrouve la recherche.

## D36 - Demandes : cartes comme à l'accueil (27/12/2026)
Demande de l'utilisateur, remplace la réduction de moitié de D35. Boutons et photo de profil : `--bf-cb` (25 k), les boutons des cartes de l'accueil. Survol identique (zoom 1,06 vers le haut, dégradé, halo, filet). « Modifier » et « Retirer » n'apparaissent qu'au survol ou au clavier, comme à l'accueil, toujours visibles au doigt ; le « + » des résultats reste visible. Barre de recherche : 50 k de haut au lieu de 62, 600 k de large au lieu de 760.

## D37 - App Jellyfin for Android TV : exploration (27/12/2026, maquette à valider)
L'app est native : aucun thème possible depuis le serveur. Un plugin peut en revanche changer ce qu'elle reçoit. Prototype hors dépôt, sur le serveur d'essai, en rejouant les demandes de l'app 0.20.3 (pas encore l'app elle-même) :
- Reconnaître l'app : son nom de client contient « Android TV ». Les demandes d'images ne portent pas de compte : une marque est ajoutée aux étiquettes d'images (`ImageTags`...) dans les réponses, l'app la renvoie dans l'adresse de l'image, le serveur redessine alors l'image (SkiaSharp, livré avec Jellyfin). 11 à 33 ms par affiche, gardée ensuite par l'app.
- Accueil : l'ordre est réécrit dans la réponse à l'app seulement ; rien n'est enregistré, l'interface web garde le sien. À traiter : l'app renvoie tous ses réglages quand on en change un, il faut alors écarter les valeurs imposées.
- Rangée « Vos demandes » : fausse bibliothèque, dans le groupe des derniers ajouts (titre imposé : « Récemment ajouté dans … »). Elle apparaît aussi dans « Mes médias » : son ouverture reste à traiter.
Essai dans l'app 0.20.3 elle-même (27/12/2026, émulateur Android TV 7.1 sans accélération, bibliothèque inventée, « Vos demandes » remplie avec les cinq derniers films) : images, fonds, ordre de l'accueil, rangée et son ouverture fonctionnent ; prototype retiré, l'app revient à son état d'origine. Pièges :
- L'app garde une image tant que son étiquette ne change pas : la marque doit porter une version (dessin, réglages).
- Une fausse bibliothèque sans `DisplayPreferencesId` ferme l'app à l'ouverture.
- « Nouveau » en haut à gauche : en bas, elle couvre la barre de progression et le titre de l'affiche. Pas d'étiquette sur un titre commencé, vu, ou sur un épisode ; plus bas si le cœur des favoris est là (pas encore vu à l'écran).
- L'affiche de la fiche a des angles droits : filet droit, sans étiquette.
Deuxième passage avec des films libres et leurs visuels TMDB : même résultat, le fondu rend les textes nettement plus lisibles sur les fonds clairs. L'image de « Vos demandes » doit elle aussi changer d'étiquette avec son contenu.
**Abandonné par l'utilisateur le 28/12/2026** : rien n'est codé dans le plugin.
Était en suspens : accord de l'utilisateur pour coder la fonction dans le plugin, essai sur un vrai boîtier (fluidité), favoris, changement d'un réglage dans l'app.

## D38 - Carrés noirs, défilement, arrivée sur l'accueil (27/12/2026)
Deux enregistrements de l'utilisateur (thème 1.3.1), étudiés image par image.
- **Carrés noirs, cause** : images dont le début est dessiné et la suite manquante, surtout au premier cran après un repos, gardées 30 à 230 ms. Code de Qt 6.9.3 (`native_skia_output_device*.cpp`) : sous Windows avec OpenGL (imposé par Jellyfin Desktop), l'image de Chromium est partagée sans attendre la fin du dessin (« we do not need to wait on it »). Rien dans la page ne peut ajouter cette attente. Même défaut mesuré ailleurs sur NVIDIA (lanbingtech/foraoffice, PR 144).
- **Le contournement D32 l'aggravait** : un calque de la taille de la fenêtre, redessiné par-dessus tout. Qt redessine toujours toute la fenêtre (pas de `supports_post_sub_buffer`) : un point de 2 px suffit.
- Moins à dessiner : aperçus flous des affiches déjà chargées retirés (un calque chacun, plus ceux qu'ils forçaient au-dessus), masque de la barre du haut retiré. Mesuré sur l'accueil d'essai : 20 calques dessinés -> 10.
- **Défilement** : Qt déplace la page d'un cran entier (son défilement doux est coupé par défaut). Le thème fait glisser la page. L'image suivante répare aussi la précédente.
- **Accueil** : Jellyfin reconstruit l'accueil à chaque visite ; les rangées n'étaient placées qu'au contrôle suivant (120 ms, plus d'une seconde sur la vidéo) et passaient sur la bannière ; la bannière suivait l'adresse, pas la page affichée. `homeSync` agit avant l'affichage. Les rangées glissaient alors sous la souris et changeaient la bannière : un pointeur immobile ne choisit plus.
- Non vérifiable ici (pas de carte NVIDIA) : le nombre de carrés noirs restants. Recours sûr si cela ne suffit pas : lancer Jellyfin Desktop avec `--disable-gpu`.

## D39 - Tri des demandes, molette plus vive (28/12/2026)
- Tri de la liste « En attente » : date de sortie ou ajouts récents (date de la demande), et sens inverse. Mêmes mots, même ordre et même geste que la barre des bibliothèques ; choisi par compte et par appareil. Un titre sans date va toujours à la fin. Pas de tri sur les résultats de recherche : TMDB les classe par pertinence. Téléphone : la barre est à côté de « En attente », la rangée du haut est pleine.
- Le serveur (plugin 1.2.0) n'envoie que l'année de sortie : à année égale, la demande la plus récente passe devant. Le thème lit la date exacte (`Date`) dès que le plugin la donne.
- Molette dans Jellyfin Desktop : l'utilisateur trouvait le glissement de D38 lent. Constante de temps 62 -> 20 ms, arrêt en 0,12 s, distance inchangée.

## D40 - Moteurs anciens : Jellyfin Media Player (29/12/2026)
Signalé par l'utilisateur sur Mac : rien au survol de l'accueil, page des demandes sans affiches.
- **Cause** : Jellyfin Media Player 1.12.0 utilise Qt 5.15, donc Chromium 83. Un sélecteur inconnu (`:is`, `:has`, `:focus-visible`) fait tomber toute la règle, liste comprise ; `aspect-ratio`, `inset` et `gap` en flex n'existent pas. Au survol, `pointer-events: none` était compris, la règle qui le rétablit sur l'image non.
- **Plancher du thème : Chromium 83.** `:is` retiré ; hauteurs par `padding-bottom` ; `:has` seul dans sa règle, doublé d'une classe posée par le script là où il manque (`bf-h-*`, `html.bf-nohas`) ; marges dans `@supports not (appearance: none)` ; clavier : `html.bf-nofv` et `html.bf-kbd`.
- `tools/theme.py` refuse désormais ces écritures, donc la CI aussi.
- Vérifié dans Chromium 83 et 88 : accueil, favoris, demandes (affiches, vignettes, saisons, fiche), fenêtre du thème, page du plugin ; fiches, bibliothèques et recherche dans Chromium 83, ordinateur et TV. Les 1 745 règles ont été soumises au moteur. Non vérifié : un vrai Mac.
- **Carrés noirs** : sans rapport. Ils sont vus dans Jellyfin Desktop 2.1.0-pre2, Qt 6.9.3 (Chromium 130), qui connaît toutes ces écritures ; cause en D38.
- « Toutes les saisons » ne coche ni les épisodes spéciaux (règle confirmée par l'utilisateur le 29/12/2026) ni les saisons à venir.
- Piège des essais : fermer brutalement un navigateur peut arrêter Jellyfin 12.4 (`SynchronizationLockException` dans `WebSocketController.DisposeAsync`, hors plugin).
