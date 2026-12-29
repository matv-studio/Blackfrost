/* =====================================================================
   BLACKFROST - settings page, drawn in the plugin's page of the dashboard. It is part of the theme, so an update
   of the theme can bring new settings. Reads GET Blackfrost/Theme, writes POST Blackfrost/Theme.
   ===================================================================== */
window.BlackfrostSettings = function (root, st) {
  'use strict';
  if (!root) return;
  var FR = /^fr\b/i.test(document.documentElement.lang || navigator.language || ''), D = document;
  function L(fr, en) { return FR ? fr : en; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(method, path, body) {
    var o = { type: method, url: ApiClient.getUrl(path) };
    if (body !== undefined) { o.data = typeof body === 'string' ? body : JSON.stringify(body); o.contentType = typeof body === 'string' ? 'text/plain' : 'application/json'; }
    if (method === 'GET' || /Update|Use|logo/.test(path)) o.dataType = 'json';
    return ApiClient.ajax(o);
  }
  var NAMES = FR ? { fr: 'Français', en: 'Anglais', es: 'Espagnol', de: 'Allemand', it: 'Italien', pt: 'Portugais', nl: 'Néerlandais', pl: 'Polonais', sv: 'Suédois', da: 'Danois', no: 'Norvégien', fi: 'Finnois', tr: 'Turc', ru: 'Russe', ar: 'Arabe', ja: 'Japonais', ko: 'Coréen', zh: 'Chinois' }
    : { fr: 'French', en: 'English', es: 'Spanish', de: 'German', it: 'Italian', pt: 'Portuguese', nl: 'Dutch', pl: 'Polish', sv: 'Swedish', da: 'Danish', no: 'Norwegian', fi: 'Finnish', tr: 'Turkish', ru: 'Russian', ar: 'Arabic', ja: 'Japanese', ko: 'Korean', zh: 'Chinese' };
  var DEF = { logo: 'frost', logoUrl: '', name: 'Blackfrost', accent: '#f5f5f4', reach: 'standard', radius: 16, play: 'corner', bars: true, calm: false, top: [], side: [], hero: true, featured: 'resume', badge: true, back: true, warn: false, warnAt: '04:30', next: 10, nextEnd: false, note: false, noteText: '' };
  var ACCENTS = [['#f5f5f4', L('Givre', 'Frost')], ['#7cc7f2', L('Glace', 'Ice')], ['#ff6b6b', L('Rouge', 'Red')], ['#f0b429', L('Ambre', 'Amber')], ['#b79cff', L('Violet', 'Violet')]];
  var ICON = { req: 'M20 11V7.5A2.5 2.5 0 0 0 17.5 5h-11A2.5 2.5 0 0 0 4 7.5v9A2.5 2.5 0 0 0 6.5 19H11M8.3 5v14M4 9.7h4.3M4 14.3h4.3M15.7 5v5.5M17.8 14v7M14.3 17.5h7', home: 'M3 11l9-8 9 8M5 9.5V21h14V9.5', movies: 'M3 5h18v14H3zM8 5v14M16 5v14M3 12h18', tvshows: 'M3 7h18v12H3zM8 3l4 4 4-4', boxsets: 'M4 8h16v12H4zM6 4h12', lib: 'M3 6h7l2 2h9v11H3z', fav: 'M12 20C5 15 3 12 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8C21 12 19 15 12 20z', search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l5 5', dash: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', menu: 'M4 6h16M4 12h16M4 18h16' };
  var FROST = 'M12 2v20M3.34 7l17.32 10M20.66 7L3.34 17M9 4l3 3 3-3M9 20l3-3 3 3M3.5 10.6l4.1-1.1-1.1-4.1M20.5 13.4l-4.1 1.1 1.1 4.1M20.5 10.6l-4.1-1.1 1.1-4.1M3.5 13.4l4.1 1.1-1.1 4.1';
  function svg(d, w) { return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; }
  var S = { tab: 'look', wheel: false, hue: 0, dirty: false, busy: false, views: [], lang: null, find: '' }, C = {}, langs, applied;
  function take() {
    C = Object.assign({}, DEF, st.settings || {});
    langs = String(st.languages || '').split(/[,; ]+/).filter(Boolean);
    S.wheel = !ACCENTS.some(function (a) { return a[0] === C.accent; });
    applied = look4(st);
  }
  // what the clients show: when it changes, the page loads again so this browser shows it too
  function look4(s) { return JSON.stringify([s.mode, s.settings || {}, s.theme.id]); }
  function again() {
    try {
      sessionStorage.setItem('bf-set', JSON.stringify({ tab: S.tab, y: window.pageYOffset || (back && back.y) || 0, find: S.find, saved: !!S.saved }));
      if (st.mode === 'me') localStorage.setItem('bf-only', '1'); else localStorage.removeItem('bf-only');   // the loader starts right away
    } catch (x) {}
    // the loader as the server gives it now, not a copy the browser was told to keep
    var go = function () { location.reload(); };
    fetch(ApiClient.getUrl('Blackfrost/boot.js'), { cache: 'reload' }).then(go, go);
  }
  // the bars: every entry this server has, in the saved order, new libraries after the others
  function barItems(key) {
    var libs = S.views.map(function (v) { return { id: 'lib:' + v.Id, label: v.Name, icon: v.CollectionType, box: v.CollectionType === 'boxsets' }; });
    if (key === 'side') libs.sort(function (a, b) { return a.box - b.box; });
    var home = { id: 'home', label: L('Accueil', 'Home'), icon: 'home' }, sea = { id: 'search', label: L('Recherche', 'Search'), icon: 'search' }, req = st.requests ? [{ id: 'req', label: L('Demander du contenu', 'Request content'), icon: 'req' }] : [];
    var all = key === 'top' ? [home, { id: 'fav', label: L('Favoris', 'Favorites'), icon: 'fav' }].concat(libs.map(function (l) { return Object.assign({ def: l.box }, l); }), req, [sea, { id: 'clock', label: L('Heure', 'Clock') }])
      : [home].concat(libs, [sea], req, [{ id: 'dash', label: L('Tableau de bord', 'Dashboard'), icon: 'dash' }, { id: 'menu', label: 'Menu', icon: 'menu' }]);
    var saved = C[key] || [], out = [];
    saved.forEach(function (o) { var it = all.filter(function (a) { return a.id === o.id; })[0]; if (it) out.push(Object.assign({}, it, { on: o.on !== false })); });
    all.forEach(function (it) {
      if (out.some(function (o) { return o.id === it.id; })) return;
      var at = out.length, isLib = /^lib:/.test(it.id);
      if (it.id === 'req') out.forEach(function (o, i) { if (o.id === 'search') at = i + (key === 'side' ? 1 : 0); });
      if (saved.length && isLib) out.forEach(function (o, i) { if (/^lib:/.test(o.id)) at = i + 1; });
      out.splice(at, 0, Object.assign({}, it, { on: it.def !== false }));
    });
    return out;
  }
  function setBar(key, list) { C[key] = list.map(function (o) { return { id: o.id, on: o.on }; }); }

  /* ---------- colours ---------- */
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function toHsv(h) { var a = rgb(h).map(function (v) { return v / 255; }), M = Math.max.apply(0, a), m = Math.min.apply(0, a), d = M - m, x = 0; if (d) x = M === a[0] ? ((a[1] - a[2]) / d + 6) % 6 : M === a[1] ? (a[2] - a[0]) / d + 2 : (a[0] - a[1]) / d + 4; return [x * 60, M ? d / M : 0, M]; }
  function toHex(h, s, v) { function f(n) { var k = (n + h / 60) % 6; return ('0' + Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16)).slice(-2); } return '#' + f(5) + f(3) + f(1); }
  function ink(h) { var c = rgb(h); return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 128 ? '#0a0a0b' : '#ffffff'; }

  /* ---------- pieces ---------- */
  function sw(k, on, label, tip) {
    return '<div class="r"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><span>' + esc(label) + '</span><button type="button" class="sw" role="switch" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" data-sw="' + k + '"><i></i></button></div>';
  }
  function field(label, inner, tip) { return '<label class="f' + (inner.indexOf('<output') === 0 ? ' v' : '') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><b>' + esc(label) + '</b>' + inner + '</label>'; }
  function opts(list, v) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function look() {
    var custom = S.wheel, h = '<div class="f"><b>' + L('Logo en haut à gauche', 'Logo at the top left') + '</b><div class="logos">' + [['frost', 'Blackfrost'], ['jellyfin', 'Jellyfin'], ['image', 'Image'], ['none', L('Aucun', 'None')]].map(function (l) {
      return '<button type="button" data-logo="' + l[0] + '" aria-pressed="' + (C.logo === l[0]) + '">' + (l[0] === 'none' ? '' : '<span class="lg">' + logoHtml(l[0]) + '</span>') + '<span>' + l[1] + '</span></button>';
    }).join('') + '</div>' + (C.logo === 'image' ? '<div class="row"><button type="button" class="b2" data-act="pick" title="' + L('PNG, JPEG, WebP ou SVG, 512 Ko au plus', 'PNG, JPEG, WebP or SVG, 512 KB at most') + '">' + L('Choisir un fichier', 'Choose a file') + '</button><input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden><input type="text" data-k="logoUrl" value="' + esc(/^https?:/.test(C.logoUrl) ? C.logoUrl : '') + '" placeholder="' + L('ou une adresse https://', 'or an https:// address') + '" aria-label="' + L('Adresse de l’image', 'Image address') + '"></div><p class="mut drop" role="status">' + (S.noPick ? L('Cette application n’ouvre pas la fenêtre de choix : glisse l’image ici, ou colle-la (Ctrl+V).', 'This app does not open the file window: drop the image here, or paste it (Ctrl+V).') : L('Ou glisse l’image ici, ou colle-la (Ctrl+V).', 'Or drop the image here, or paste it (Ctrl+V).')) + '</p>' : '') + '</div>';
    h += field(L('Nom dans le menu', 'Name in the menu'), '<input type="text" maxlength="30" data-k="name" value="' + esc(C.name) + '">');
    h += '<div class="f"><b>' + L('Couleur d’accent', 'Accent colour') + '</b><div class="dots">' + ACCENTS.map(function (a) {
      return '<button type="button" data-accent="' + a[0] + '" title="' + a[1] + '" aria-label="' + a[1] + '" aria-pressed="' + (!custom && C.accent === a[0]) + '" style="background:' + a[0] + '"></button>';
    }).join('') + '<button type="button" class="rainbow" data-act="wheel" title="' + L('Couleur personnalisée', 'Custom colour') + '" aria-label="' + L('Couleur personnalisée', 'Custom colour') + '" aria-pressed="' + custom + '"></button></div>';
    if (custom) h += '<div class="pick"><button type="button" class="wheel" aria-label="' + L('Roue chromatique : teinte autour, saturation vers le bord (flèches du clavier)', 'Colour wheel: hue around, saturation towards the edge (arrow keys)') + '"><i></i></button><div><label class="f"><span>' + L('Luminosité', 'Brightness') + '</span><input type="range" min="20" max="100" data-act="light"></label><label class="f"><span>' + L('Code', 'Code') + '</span><input type="text" spellcheck="false" maxlength="7" data-act="hex"></label></div></div>';
    var hue = rgb(C.accent), grey = Math.max.apply(0, hue) - Math.min.apply(0, hue) <= 24;   // white, grey: no scope to choose
    h += '</div>' + (grey ? '' : field(L('Portée de l’accent', 'Accent scope'), '<select data-k="reach">' + opts([['standard', L('Standard', 'Standard')], ['wide', L('Étendue', 'Extended')]], C.reach) + '</select>', L('Standard : progression, sélection et bouton principal. Étendue : aussi les boutons secondaires, les badges, les survols, les icônes de menu et les barres de défilement', 'Standard: progress, selection and the main button. Extended: also secondary buttons, labels, hovers, menu icons and scroll bars')));
    h += field(L('Arrondi des affiches', 'Poster corners'), '<output>' + C.radius + ' px</output><input type="range" min="0" max="28" data-k="radius" value="' + C.radius + '">');
    h += field(L('Bouton lecture des affiches', 'Play button on posters'), '<select data-k="play">' + opts([['corner', L('En bas à gauche, réduit', 'Bottom left, small')], ['center', L('Au centre', 'In the centre')]], C.play) + '</select>');
    return h + '<div>' + sw('bars', C.bars, L('Barres de défilement', 'Scroll bars'), L('Masquées, elles laissent place à des flèches à droite du titre de chaque rangée. Chacun peut choisir pour lui dans Profil › Paramètres du thème', 'Hidden, they give way to arrows at the right of each row’s title. Everyone can choose for themselves in Profile › Theme settings')) +
      sw('calm', C.calm, L('Effets réduits', 'Reduced effects'), L('Jellyfin Desktop seulement : ni zoom ni fondu sur les cartes et les menus', 'Jellyfin Desktop only: no zoom, no fade on cards and menus')) + '</div>';
  }
  function nav() {
    return [['top', L('Barre du haut', 'Top bar')], ['side', L('Barre latérale', 'Side bar')]].map(function (b) {
      var l = barItems(b[0]);
      return '<div><h3>' + b[1] + '</h3>' + l.map(function (o, i) {
        return '<div class="r' + (o.on ? '' : ' off') + '"><span>' + esc(o.label) + '</span>' + [[-1, L('Monter', 'Move up'), 'M6 15l6-6 6 6'], [1, L('Descendre', 'Move down'), 'M6 9l6 6 6-6']].map(function (m) {
          return '<button type="button" class="ib" data-move="' + b[0] + ':' + i + ':' + m[0] + '" title="' + m[1] + '" aria-label="' + m[1] + ' : ' + esc(o.label) + '"' + (i + m[0] < 0 || i + m[0] >= l.length ? ' disabled' : '') + '>' + svg(m[2], 2) + '</button>';
        }).join('') + '<button type="button" class="sw" role="switch" aria-checked="' + o.on + '" aria-label="' + esc(o.label) + '" data-bar="' + b[0] + ':' + i + '"><i></i></button></div>';
      }).join('') + '</div>';
    }).join('');
  }
  function home() {
    return '<div>' + sw('hero', C.hero, L('Panneau d’accueil', 'Home billboard'), L('Le grand visuel en haut de la page', 'The large picture at the top of the page')) +
      sw('badge', C.badge, L('Étiquette « Nouveau »', '“New” label'), L('Sur les ajouts des 14 derniers jours', 'On what was added in the last 14 days')) +
      sw('back', C.back, L('Bouton retour', 'Back button'), L('Sur ordinateur, hors accueil et lecteur', 'On computers, except on Home and in the player')) +
      sw('nextEnd', C.nextEnd, L('Épisode suivant : attendre la fin', 'Next episode: wait for the end'), L('Sinon, il démarre après le délai ci-dessous. Chacun peut choisir pour lui dans Profil › Paramètres du thème', 'Otherwise it starts after the delay below. Everyone can choose for themselves in Profile › Theme settings')) +
      sw('warn', C.warn, L('Avertir avant le redémarrage', 'Warn before the restart'), L('Compte à rebours de 15 s, dans le lecteur seulement', '15 s countdown, in the player only')) +
      sw('note', C.note, L('Conseiller l’application', 'Suggest the app'), L('Bandeau affiché dans un navigateur, à l’accueil et à la connexion', 'Banner shown in a browser, on Home and at sign-in')) + '</div>' +
      (C.hero ? field(L('Titre mis en avant', 'Featured title'), '<select data-k="featured">' + opts([['resume', L('Reprise en cours, sinon au hasard', 'What you are watching, else at random')], ['random', L('Toujours au hasard', 'Always at random')], ['latest', L('Dernier ajout', 'Newest title')]], C.featured) + '</select>') : '') +
      (C.nextEnd ? '' : field(L('Épisode suivant après', 'Next episode after'), '<output>' + C.next + ' s</output><input type="range" min="3" max="60" data-k="next" value="' + C.next + '">', L('Compté à partir de l’encart « épisode suivant »', 'Counted from the “next episode” box'))) +
      (C.warn ? field(L('Heure du redémarrage quotidien', 'Time of the daily restart'), '<input type="time" data-k="warnAt" value="' + esc(C.warnAt) + '">', L('Heure du serveur', 'Server time')) : '') +
      (C.note ? field(L('Message du bandeau', 'Banner message'), '<input type="text" maxlength="300" data-k="noteText" value="' + esc(C.noteText) + '" placeholder="' + L('L’application Jellyfin lit plus de formats que le navigateur…', 'The Jellyfin app plays more formats than the browser…') + '">') : '');
  }
  function lang() {
    var l = S.lang; if (!l) return '<p class="mut">…</p>';
    var add = Object.keys(NAMES).filter(function (k) { return langs.indexOf(k) < 0; });
    var h = '<div class="f"><b>' + L('Langues à traduire', 'Languages to fetch') + '</b><div class="row">' + langs.map(function (k) { return '<button type="button" class="chip" data-rml="' + esc(k) + '" title="' + L('Retirer', 'Remove') + '">' + esc(NAMES[k] || k) + svg('M6 6l12 12M18 6L6 18', 2) + '</button>'; }).join('') +
      '<select data-act="addl" aria-label="' + L('Ajouter une langue', 'Add a language') + '"><option value="">' + L('Ajouter…', 'Add…') + '</option>' + opts(add.map(function (k) { return [k, NAMES[k]]; }), '') + '</select></div></div>';
    h += '<div>' + sw('titles', st.translateTitles, L('Traduire aussi les titres', 'Translate titles too'), L('Sinon, seulement les résumés', 'Otherwise, summaries only')) +
      '<div class="r"><span>' + L('Traductions', 'Translations') + '<small>' + (Object.keys(l.counts || {}).map(function (k) { return esc(NAMES[k] || k) + ' : ' + l.counts[k].toLocaleString(); }).join(' · ') || L('aucune', 'none')) + '</small></span><button type="button" class="b2" data-act="run" title="' + L('Cherche les traductions manquantes', 'Fetches the missing translations') + '">' + (S.ran ? L('Lancé', 'Started') : L('Compléter', 'Fetch')) + '</button></div>' +
      '<label class="r"><span>' + L('Dossier', 'Folder') + '</span><input type="text" data-st="storagePath" value="' + esc(st.storagePath) + '" placeholder="' + esc(l.path) + '" title="' + L('Vide : le dossier du plugin. Il sert aussi quand celui-ci n’est pas accessible en écriture', 'Empty: the plugin’s folder. It is also used when this one cannot be written') + '"></label>' +
      (l.configuredPath && !l.usingConfiguredPath ? '<p class="warn">' + L('Ce dossier n’est pas utilisable ; celui du plugin sert à la place.', 'This folder cannot be used; the plugin’s folder is used instead.') + '</p>' : '') + '</div>';
    h += '<div><h3 title="' + L('Automatique : la langue d’affichage signalée par l’appareil. L’app Android TV ne la signale pas : la choisir ici', 'Automatic: the display language the device reports. The Android TV app does not report it: choose it here') + '">' + L('Titres et résumés par appareil', 'Titles and summaries by device') + '</h3>' +
      '<input type="text" class="find" data-act="find" value="' + esc(S.find) + '" placeholder="' + L('Rechercher un appareil ou un utilisateur', 'Search a device or a user') + '" aria-label="' + L('Rechercher un appareil ou un utilisateur', 'Search a device or a user') + '" autocomplete="off" spellcheck="false"><p class="mut none" role="status" hidden>' + L('Aucun résultat', 'No result') + '</p>' + (l.devices || []).map(function (d) {
      return '<div class="r dev" data-find="' + esc(plain([d.name, d.app, d.user].filter(Boolean).join(' '))) + '"><span><b>' + esc(d.name) + '</b><small>' + esc([d.app, d.user].filter(Boolean).join(' · ')) + '</small></span><select data-dev="' + esc(d.id) + '" aria-label="' + L('Langue de ', 'Language of ') + esc(d.name) + '">' +
        opts([['', L('Automatique', 'Automatic') + (d.reported ? ' (' + (NAMES[d.reported] || d.reported) + ')' : '')], ['none', L('Langue de la bibliothèque', 'Library’s language')]].concat(langs.map(function (k) { return [k, NAMES[k] || k]; })), d.language || '') + '</select></div>';
    }).join('') + '</div>';
    return h;
  }
  // no accent, no capital: "televiseur" finds « Téléviseur »; every word typed must be there
  function plain(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function sift() {
    var words = plain(S.find).split(/\s+/).filter(Boolean), n = 0, rows = root.querySelectorAll('[data-find]'), none = root.querySelector('.none');
    [].forEach.call(rows, function (r) { var t = r.getAttribute('data-find'), yes = words.every(function (w) { return t.indexOf(w) >= 0; }); r.hidden = !yes; if (yes) n++; });
    if (none) none.hidden = n > 0 || !rows.length;
  }
  function cmp(a, b) { a = a.split('.'); b = b.split('.'); for (var i = 0; i < 3; i++) if (+a[i] !== +b[i]) return +a[i] - +b[i]; return 0; }
  function upd() {
    var news = st.latest && cmp(st.latest, st.theme.version) > 0;
    var why = { network: L('GitHub injoignable', 'GitHub cannot be reached'), missing: L('Dépôt introuvable ou privé', 'Repository not found or private'), plugin: L('Le plugin doit être mis à jour d’abord', 'The plugin has to be updated first'), invalid: L('Version refusée : fichiers incomplets', 'Version refused: incomplete files') }[st.problem];
    var h = '<div class="box"><div><strong>' + L('Thème ', 'Theme ') + esc(st.theme.version) + '</strong><small' + (why ? ' class="warn"' : '') + '>' + (why || (news ? L('Version ', 'Version ') + esc(st.latest) + L(' disponible', ' available') : st.latest ? L('À jour', 'Up to date') : L('Pas encore vérifié', 'Not checked yet'))) + '</small></div><button type="button" class="' + (news ? 'b1' : 'b2') + '" data-act="' + (news ? 'install' : 'check') + '"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? '…' : news ? L('Mettre à jour', 'Update') : L('Vérifier', 'Check')) + '</button></div>';
    h += '<div>' + sw('auto', st.autoUpdate, L('Mettre à jour automatiquement', 'Update automatically'), L('Vérifie chaque nuit. Les versions précédentes restent sur le serveur', 'Checks every night. Earlier versions stay on the server')) + '</div>';
    h += '<div><h3>' + L('Versions gardées sur le serveur', 'Versions kept on the server') + '</h3>' + st.versions.map(function (v) {
      return '<div class="r"><span>' + esc(v.version) + '<small>' + esc(v.date ? new Date(v.date + 'T12:00').toLocaleDateString() : '') + '</small></span>' + (v.id === st.theme.id ? '<em>' + L('En service', 'In use') + '</em>' : '<button type="button" class="b2" data-use="' + esc(v.id) + '">' + (cmp(v.version, st.theme.version) < 0 ? L('Revenir à celle-ci', 'Go back to it') : L('Utiliser', 'Use it')) + '</button>') + '</div>';
    }).join('') + '</div>';
    return h + '<p class="mut">Plugin ' + esc(st.plugin) + ' · <a href="https://github.com/' + esc(st.repository) + '" target="_blank" rel="noopener noreferrer">' + esc(st.repository) + '</a></p>';
  }
  function logoHtml(k) {
    if (k === 'frost') return svg(FROST, 1.6);
    if (k === 'jellyfin') return '<img alt="" src="favicons/touchicon144.png">';
    if (k === 'image') return C.logoUrl ? '<img alt="" src="' + esc(/^https?:/.test(C.logoUrl) ? C.logoUrl : ApiClient.getUrl(C.logoUrl)) + '">' : svg('M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', 1.6);
    return '';
  }
  function preview() {
    var top = barItems('top').filter(function (o) { return o.on; }), clock = top.some(function (o) { return o.id === 'clock'; });
    top = top.filter(function (o) { return o.id !== 'clock'; });
    var side = barItems('side').filter(function (o) { return o.on; }), foot = side.length;
    while (foot && /^(search|dash|menu)$/.test(side[foot - 1].id)) foot--;
    var many = top.filter(function (o) { return o.id !== 'req'; }).length > 4;   // as the theme: Home and Favorites keep their icon only
    function slot(o) { return '<span title="' + esc(o.label) + '"' + (o.id === 'home' ? ' class="on"' : '') + '>' + svg(ICON[o.icon] || ICON.lib, 2) + '</span>'; }
    var posters = [0, 1, 2, 3].map(function (i) { return '<div style="background:' + ['#3b4a57', '#5b3a36', '#38503f', '#4d4366'][i] + '">' + (i === 3 ? '<s class="' + C.play + '">' + svg('M8 5v14l11-7z', 0) + '</s>' : '') + (C.badge && i < 2 ? '<b>' + L('Nouveau', 'New') + '</b>' : '') + '</div>'; }).join('');
    return '<div class="pv" style="--a:' + C.accent + ';--l:' + (ink(C.accent) === '#0a0a0b' || Math.max.apply(0, rgb(C.accent)) > 150 ? C.accent : '#f5f5f4') + ';--i:' + ink(C.accent) + ';--r:' + C.radius * 0.55 + 'px"><div class="pt"><span class="lg">' + logoHtml(C.logo) + '</span><div class="cap">' + top.map(function (o) { return '<span' + (o.id === 'home' ? ' class="on"' : '') + '>' + (o.id === 'search' || o.id === 'req' || (many && (o.id === 'home' || o.id === 'fav')) ? svg(ICON[o.icon], 2) : esc(o.label)) + '</span>'; }).join('') + '</div><time>' + (clock ? '20:15' : '') + '</time></div>' +
      '<div class="pb"><div class="rail">' + side.slice(0, foot).map(slot).join('') + '<u></u>' + side.slice(foot).map(slot).join('') + '</div><div class="pm">' + (C.hero ? '<div class="hero"><strong>' + L('Titre du film', 'Movie title') + '</strong><div><span class="on">' + (C.featured === 'resume' ? L('Reprendre', 'Resume') : L('Lecture', 'Play')) + '</span><span>' + L('Détails', 'Details') + '</span></div></div>' : '') +
      '<div class="ph"><strong>' + L('Ajouts récents', 'Recently added') + '</strong>' + (C.bars ? '' : '<span class="ar">' + svg('M15 6l-6 6 6 6', 2.4) + svg('M9 6l6 6-6 6', 2.4) + '</span>') + '</div><div class="ps">' + posters + '</div>' + (C.bars ? '<i class="bar"></i>' : '') + (C.hero ? '' : '<div class="ps">' + posters.replace(/<b>.*?<\/b>/g, '') + '</div>') + '</div></div></div>';
  }
  var CSS = '.bfs{max-width:72em;color:#e8e8e8;font-size:1em;line-height:1.45}.bfs *{box-sizing:border-box}.bfs button,.bfs input,.bfs select{font:inherit;color:inherit}.bfs button{cursor:pointer;border:0;background:none}.bfs button:disabled{opacity:.35;cursor:default}.bfs :focus-visible{outline:2px solid #00a4dc;outline-offset:2px}.bf-kbd .bfs :focus{outline:2px solid #00a4dc;outline-offset:2px}' +
    '.bfs svg{width:20px;height:20px;display:block}.bfs header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px}.bfs h2{margin:0;font-size:1.75em;font-weight:500}.bfs h3{margin:0 0 8px;font-size:1.1em;font-weight:600}' +
    '.bfs .seg{display:flex;flex-wrap:wrap;padding:4px;border-radius:8px;background:#1f1f1f}.bfs .seg button{min-height:40px;padding:0 16px;border-radius:6px;color:#c8c8c8;font-weight:600}.bfs .seg [aria-pressed=true]{background:#00a4dc;color:#001a24}' +
    '.bfs nav{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid #303030;margin-bottom:24px}.bfs nav button{min-height:46px;padding:0 16px;border-bottom:2px solid transparent;color:#b5b5b5;font-weight:500}.bfs nav [aria-pressed=true]{border-color:#00a4dc;color:#fff}' +
    '.bfs .cols{display:flex;flex-wrap:wrap;align-items:flex-start;gap:32px}.bfs .main{flex:1 1 24em;min-width:0;display:flex;flex-direction:column;gap:24px}.bfs .wide{max-width:44em}.bfs aside{flex:1 1 26em;min-width:0;position:sticky;top:5em}.bfs aside>small{display:block;margin:0 0 10px;color:#b5b5b5}' +
    '.bfs .f{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px}.bfs .f>b{font-size:1.1em;font-weight:600}.bfs .f>*{flex:1 0 100%}.bfs .f>output{flex:0 0 auto;color:#b5b5b5}.bfs .f>output{order:0}.bfs .f.v>b{flex:1 1 auto}.bfs .f>span{color:#c8c8c8;font-size:.93em}' +
    '.bfs input[type=text],.bfs input[type=time],.bfs select{min-height:44px;min-width:0;padding:0 12px;border:1px solid #4a4a4a;border-radius:6px;background:#1a1a1a;color-scheme:dark}.bfs input[type=range]{width:100%;height:32px;margin:0;accent-color:#00a4dc}' +
    '.bfs .row{display:flex;flex-wrap:wrap;gap:10px}.bfs .row input{flex:1 1 12em}.bfs .logos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.bfs .logos button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:84px;border:2px solid transparent;border-radius:8px;background:#1f1f1f;font-size:.93em}.bfs .logos [aria-pressed=true]{border-color:#00a4dc}.bfs .lg{display:grid;place-items:center;width:28px;height:28px}.bfs .lg img{width:26px;height:26px;object-fit:contain}.bfs .lg svg{width:26px;height:26px}' +
    '.bfs .dots{display:flex;flex-wrap:wrap;gap:12px}.bfs .dots button{width:44px;height:44px;border-radius:50%;border:3px solid #101010;box-shadow:0 0 0 2px #3a3a3a}.bfs .dots [aria-pressed=true]{box-shadow:0 0 0 2px #00a4dc}.bfs .rainbow{background:conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)}' +
    '.bfs .pick{display:flex;flex-wrap:wrap;align-items:center;gap:24px;padding:20px;border-radius:8px;background:#1f1f1f}.bfs .pick>div{flex:1 1 9em;min-width:0;display:flex;flex-direction:column;gap:16px}.bfs .wheel{position:relative;flex:none;width:184px;height:184px;padding:0;border-radius:50%;touch-action:none;cursor:crosshair!important;background:radial-gradient(circle closest-side,#fff,rgba(255,255,255,0)),conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)}.bfs .wheel i{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #000;pointer-events:none}' +
    '.bfs .r{display:flex;align-items:center;gap:4px;min-height:54px;border-top:1px solid #2b2b2b}.bfs .r>span{flex:1;min-width:0}.bfs .r small{margin-left:12px;color:#a5a5a5;font-size:.87em}.bfs .off>span{color:#9a9a9a}.bfs .r em{font-style:normal;color:#7fd3ee;font-size:.93em}.bfs label.r{gap:16px}.bfs label.r>span{flex:0 0 6em}.bfs label.r input{flex:1}' +
    '.bfs .find{width:100%;margin-bottom:12px}.bfs [hidden]{display:none!important}.bfs .none{padding:14px 0;border-top:1px solid #2b2b2b}.bfs .dev{padding:10px 0;gap:16px}.bfs .dev small{display:block;margin:0}.bfs .dev select{flex:0 1 15em}@media(max-width:36em){.bfs .dev{flex-wrap:wrap}.bfs .dev>span,.bfs .dev select{flex:1 1 100%}}' +
    '.bfs .ib{display:grid;place-items:center;width:44px;height:44px;padding:0;color:#b5b5b5}.bfs .ib svg{width:18px;height:18px}.bfs .sw{flex:none;width:52px;height:44px;padding:0 4px}.bfs .sw i{display:block;width:44px;height:24px;padding:3px;border-radius:12px;background:#555;transition:background .15s}.bfs .sw i::before{content:"";display:block;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}.bfs .sw[aria-checked=true] i{background:#0089b8}.bfs .sw[aria-checked=true] i::before{transform:translateX(20px)}' +
    '.bfs .b1{min-height:46px;padding:0 24px;border-radius:6px;background:#00a4dc;color:#001a24;font-weight:700}.bfs .b2{min-height:44px;padding:0 14px;border:1px solid #4a4a4a!important;border-radius:6px}.bfs .b3{min-height:46px;padding:0 16px;color:#c8c8c8}.bfs .chip{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 12px 0 16px;border-radius:22px;background:#2b2b2b}.bfs .chip svg{width:14px;height:14px}' +
    '.bfs .box{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;padding:20px;border-radius:8px;background:#1f1f1f}.bfs .box strong{display:block;font-size:1.3em;font-weight:600}.bfs .box small,.bfs .mut{color:#b5b5b5;margin:0}.bfs .mut a{color:#7fd3ee}.bfs .warn{color:#ffb74d!important;margin:0}.bfs .save{display:flex;gap:12px}' +
    '.bfs .pv{overflow:hidden;border:1px solid #303030;border-radius:10px;background:#0a0a0b;color:#f5f5f4;font-size:11px}.bfs .pt{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;height:52px;padding:0 10px}.bfs .pt .lg{margin:auto;color:var(--l)}.bfs .cap{justify-self:center;display:flex;gap:2px;max-width:100%;overflow:hidden;padding:3px;border-radius:99px;border:1px solid #2a2a2d;background:#121214}.bfs .cap:empty{display:none}.bfs .cap span{display:flex;align-items:center;padding:.45em .8em;border-radius:99px;color:#c4c4c2;font-weight:600;white-space:nowrap}.bfs .cap svg{width:1.1em;height:1.1em}.bfs .cap .on,.bfs .hero .on{background:var(--a)!important;color:var(--i)!important}.bfs .pt time{text-align:right;color:#c4c4c2}' +
    '.bfs .pb{display:grid;grid-template-columns:44px minmax(0,1fr);padding:0 10px 14px;min-height:360px}.bfs .rail{display:flex;flex-direction:column;align-items:center;gap:8px;padding-top:10px}.bfs .rail span{display:grid;place-items:center;width:24px;height:24px;border-radius:6px;color:#a5a5a3}.bfs .rail .on{background:#2a2a2d;color:#f5f5f4}.bfs .rail svg{width:14px;height:14px}.bfs .rail u{flex:1}.bfs .pm{display:flex;flex-direction:column;gap:10px;min-width:0;padding-left:8px}' +
    '.bfs .hero{display:flex;flex-direction:column;justify-content:flex-end;gap:8px;height:150px;padding:16px;border-radius:8px;background:#1d2730}.bfs .hero strong{font-size:26px;line-height:1}.bfs .hero div{display:flex;gap:6px}.bfs .hero span{padding:6px 12px;border-radius:99px;background:#33404b;font-weight:700}.bfs .ph{display:flex;justify-content:space-between;align-items:center;height:22px;font-size:14px}.bfs .ar{display:flex;gap:6px}.bfs .ar svg{width:22px;height:22px;padding:5px;border-radius:50%;background:#1b1b1e}' +
    '.bfs .ps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.bfs .ps div{position:relative;padding-bottom:150%;border-radius:var(--r)}.bfs .ps b{position:absolute;left:5px;bottom:5px;padding:2px 5px;border-radius:4px;background:#f5f5f4;color:#0a0a0b;font-size:10px}.bfs .ps s{position:absolute;display:grid;place-items:center;border-radius:50%;background:var(--a);color:var(--i);width:24px;height:24px;left:6px;bottom:6px}.bfs .ps s.center{width:34px;height:34px;left:calc(50% - 17px);bottom:calc(50% - 17px)}.bfs .ps s svg{width:60%;height:60%;fill:currentColor}.bfs .bar{width:45%;height:4px;border-radius:2px;background:#3b3b3e}@media(prefers-reduced-motion:reduce){.bfs *{transition:none!important}}' +
    // no gap in flex rows before Chromium 84 (Jellyfin Media Player): margins
    '@supports not (appearance:none){.bfs header>*{margin:0 16px 8px 0}.bfs header>:last-child{margin-right:0}.bfs nav>*+*{margin-left:4px}.bfs .cols>.main{margin-right:32px}.bfs .main>*+*{margin-top:24px}.bfs .f>*{margin-bottom:10px}.bfs .f>:last-child{margin-bottom:0}.bfs .row>*{margin:0 10px 10px 0}.bfs .logos button>*+*{margin-top:8px}.bfs .dots>*{margin:0 12px 12px 0}.bfs .pick>*+*{margin-left:24px}.bfs .pick>div>*+*{margin-top:16px}.bfs .r>*+*{margin-left:4px}.bfs label.r>*+*,.bfs .dev>*+*{margin-left:16px}.bfs .chip>*+*,.bfs .chip>svg{margin-left:8px}.bfs .box>*{margin-right:16px}.bfs .box>:last-child{margin-right:0}.bfs .save>*+*{margin-left:12px}.bfs .cap>*+*{margin-left:2px}.bfs .rail>*+*{margin-top:8px}.bfs .pm>*+*{margin-top:10px}.bfs .hero>*+*{margin-top:8px}.bfs .hero div>*+*,.bfs .ar>*+*{margin-left:6px}}';

  /* ---------- drawing ---------- */
  function paint() {
    var act = D.activeElement, keep = act && root.contains(act) && act.getAttributeNames().filter(function (n) { return /^data-/.test(n); })[0], sel = keep && '[' + keep + '="' + CSS_esc(act.getAttribute(keep)) + '"]', pos = act && act.selectionStart;
    var body = { look: look, nav: nav, home: home, lang: lang, upd: upd }[S.tab](), pv = S.tab === 'look' || S.tab === 'nav' || S.tab === 'home';
    root.innerHTML = '<style>' + CSS + '</style><div class="bfs"><header><h2>Blackfrost</h2><div class="seg" role="group" aria-label="' + L('Thème actif pour', 'Theme active for') + '">' + [['off', L('Désactivé', 'Off')], ['me', L('Seulement moi', 'Only me')], ['all', L('Tout le serveur', 'Whole server')]].map(function (m) {
      return '<button type="button" data-mode="' + m[0] + '" aria-pressed="' + (st.mode === m[0]) + '"' + (m[0] === 'me' ? ' title="' + L('Essayer le thème sur ton compte avant de l’activer pour tous', 'Try the theme on your account before turning it on for everyone') + '"' : '') + '>' + m[1] + '</button>';
    }).join('') + '</div></header><nav>' + [['look', L('Apparence', 'Appearance')], ['nav', 'Navigation'], ['home', L('Accueil', 'Home')], ['lang', L('Langues', 'Languages')], ['upd', L('Mises à jour', 'Updates')]].map(function (t) {
      return '<button type="button" data-tab="' + t[0] + '" aria-pressed="' + (S.tab === t[0]) + '">' + t[1] + '</button>';
    }).join('') + '</nav><div class="cols"><div class="main' + (pv ? '' : ' wide') + '">' + body + '<div class="save"><button type="button" class="b1" data-act="save"' + (S.dirty ? '' : ' disabled') + '>' + (S.saved && !S.dirty ? L('Enregistré', 'Saved') : L('Enregistrer', 'Save')) + '</button>' + (pv ? '<button type="button" class="b3" data-act="reset" title="' + L('Remet les réglages de cette rubrique à leur valeur d’origine', 'Puts the settings of this section back to their original value') + '">' + L('Valeurs d’origine', 'Defaults') + '</button>' : '') + '</div></div>' +
      (pv ? '<aside aria-label="' + L('Aperçu', 'Preview') + '"><small>' + L('Aperçu', 'Preview') + '</small><div class="pvx">' + preview() + '</div></aside>' : '') + '</div></div>';
    knob(); sift(); fit();
    var f = sel && root.querySelector(sel); if (f) { f.focus({ preventScroll: true }); if (pos != null && f.type === 'text') try { f.setSelectionRange(pos, pos); } catch (x) {} }
  }
  function CSS_esc(s) { return String(s).replace(/["\\]/g, '\\$&'); }
  function knob() {
    var w = root.querySelector('.wheel'); if (!w) return;
    var h = toHsv(C.accent), a = (h[1] < 0.02 ? S.hue : h[0]) * Math.PI / 180, i = w.firstChild, l = root.querySelector('[data-act="light"]'), x = root.querySelector('[data-act="hex"]');
    i.style.left = 50 + 50 * h[1] * Math.sin(a) + '%'; i.style.top = 50 - 50 * h[1] * Math.cos(a) + '%'; i.style.background = C.accent;
    if (l !== D.activeElement) l.value = Math.round(h[2] * 100);
    if (x !== D.activeElement) x.value = C.accent;
  }
  function fit() {   // many entries in the top bar: the preview's capsule gets smaller rather than cut
    var c = root.querySelector('.cap'), s = 11;
    while (c && s > 6 && c.scrollWidth > c.clientWidth + 1) { s -= 0.5; c.style.fontSize = s + 'px'; }
  }
  function touched() {   // while typing or dragging: the preview and the button only
    S.dirty = true; var b = root.querySelector('[data-act="save"]'), p = root.querySelector('.pvx');
    if (b) { b.disabled = false; b.textContent = L('Enregistrer', 'Save'); }
    if (p) p.innerHTML = preview();
    knob(); fit();
  }
  function change() { S.dirty = true; paint(); }
  function fail() { if (window.Dashboard && Dashboard.alert) Dashboard.alert(L('Le serveur n’a pas répondu. Rien n’a été changé.', 'The server did not answer. Nothing was changed.')); }
  function loadLang() { return api('GET', 'Blackfrost/Status').then(function (r) { S.lang = r; if (S.tab === 'lang') paint(); }, fail); }
  function fresh(r) { st = Object.assign(r, { mode: st.mode, settings: st.settings, autoUpdate: st.autoUpdate, languages: st.languages, translateTitles: st.translateTitles, storagePath: st.storagePath }); }

  // another version of the theme is in use: load it, unless changes not saved yet would be lost
  function shown() { if (JSON.parse(applied)[2] !== st.theme.id && !S.dirty) again(); else paint(); }

  /* ---------- actions ---------- */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    var g = function (k) { return b.getAttribute('data-' + k); }, k, p, l;
    if (g('tab')) { S.tab = g('tab'); paint(); if (S.tab === 'lang' && !S.lang) loadLang(); return; }
    if (g('mode')) { st.mode = g('mode'); return change(); }
    if (g('logo')) { C.logo = g('logo'); return change(); }
    if (g('accent')) { C.accent = g('accent'); S.wheel = false; return change(); }
    if ((k = g('sw'))) { if (k === 'titles') st.translateTitles = !st.translateTitles; else if (k === 'auto') st.autoUpdate = !st.autoUpdate; else C[k] = !C[k]; return change(); }
    if (g('bar')) { p = g('bar').split(':'); l = barItems(p[0]); l[+p[1]].on = !l[+p[1]].on; setBar(p[0], l); return change(); }
    if (g('move')) { p = g('move').split(':'); l = barItems(p[0]); var i = +p[1], j = i + +p[2], t = l[i]; l[i] = l[j]; l[j] = t; setBar(p[0], l); change(); var n = root.querySelector('[data-move="' + p[0] + ':' + j + ':' + p[2] + '"]'); if (n) n.focus({ preventScroll: true }); return; }
    if (g('rml')) { langs = langs.filter(function (x) { return x !== g('rml'); }); return change(); }
    if (g('use')) { S.busy = true; return api('POST', 'Blackfrost/Theme/Use?id=' + encodeURIComponent(g('use'))).then(function (r) { S.busy = false; fresh(r); shown(); }, function () { S.busy = false; fail(); paint(); }); }
    k = g('act');
    if (k === 'wheel') { S.wheel = !S.wheel; S.hue = toHsv(C.accent)[0]; return paint(); }
    if (k === 'pick') {
      var file = root.querySelector('input[type=file]'); file.click();
      // a file window takes the focus; Jellyfin Desktop opens none: say what works there
      return setTimeout(function () { if (D.hasFocus() && !file.files.length && !S.noPick && root.contains(file)) { S.noPick = true; paint(); } }, 1200);
    }
    if (k === 'check' || k === 'install') { S.busy = true; paint(); return api('POST', 'Blackfrost/Theme/Update?install=' + (k === 'install')).then(function (r) { S.busy = false; fresh(r); shown(); }, function () { S.busy = false; fail(); paint(); }); }
    if (k === 'run') return ApiClient.getJSON(ApiClient.getUrl('ScheduledTasks')).then(function (ts) { var t2 = ts.filter(function (x) { return x.Key === 'BlackfrostTranslate'; })[0]; return t2 && api('POST', 'ScheduledTasks/Running/' + t2.Id); }).then(function () { S.ran = true; paint(); }, fail);
    if (k === 'reset') {
      ({ look: ['logo', 'logoUrl', 'name', 'accent', 'reach', 'radius', 'play', 'bars', 'calm'], nav: ['top', 'side'], home: ['hero', 'featured', 'badge', 'back', 'warn', 'warnAt', 'next', 'nextEnd', 'note', 'noteText'] })[S.tab].forEach(function (x) { C[x] = DEF[x]; });
      S.wheel = false; return change();
    }
    if (k === 'save') {
      var pathWas = S.lang && S.lang.configuredPath, langWas = st.languages;
      b.disabled = true;
      return copyLink().then(function () {
      st.languages = langs.join(','); st.settings = Object.assign({}, st.settings, C);
      api('POST', 'Blackfrost/Theme', { mode: st.mode, settings: st.settings, autoUpdate: st.autoUpdate, languages: st.languages, translateTitles: st.translateTitles, storagePath: st.storagePath || '' }).then(function () {
        S.dirty = false; S.saved = true;
        var reload = S.lang && pathWas !== st.storagePath ? api('POST', 'Blackfrost/Reload') : Promise.resolve();
        if (look4(st) !== applied) return reload.then(again, again);
        paint();
        if (S.lang) return reload.then(loadLang);
      }).catch(function () { st.languages = langWas; fail(); paint(); });
      });
    }
  });
  root.addEventListener('input', function (e) {
    var t = e.target, k = t.getAttribute('data-k'), a = t.getAttribute('data-act');
    if (k && t.tagName === 'INPUT') { C[k] = t.type === 'range' ? +t.value : t.value; if (k === 'radius' || k === 'next') t.parentNode.querySelector('output').textContent = t.value + (k === 'next' ? ' s' : ' px'); touched(); }
    if (t.getAttribute('data-st')) { st[t.getAttribute('data-st')] = t.value; touched(); }
    if (a === 'find') { S.find = t.value; sift(); return; }
    if (a === 'light') { var h = toHsv(C.accent); C.accent = toHex(h[1] < 0.02 ? S.hue : h[0], h[1], t.value / 100); touched(); }
    if (a === 'hex' && /^#?[0-9a-f]{6}$/i.test(t.value.trim())) { C.accent = '#' + t.value.trim().replace('#', '').toLowerCase(); touched(); }
  });
  root.addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute('data-k');
    if (k && t.tagName === 'SELECT') { C[k] = t.value; return change(); }
    if (t.getAttribute('data-act') === 'addl' && t.value) { langs.push(t.value); return change(); }
    if (t.hasAttribute('data-dev')) {   // a device's language applies at once, as before
      return api('POST', 'Blackfrost/Devices?deviceId=' + encodeURIComponent(t.getAttribute('data-dev')) + '&language=' + encodeURIComponent(t.value)).then(function () { S.lang.devices.forEach(function (d) { if (d.id === t.getAttribute('data-dev')) d.language = t.value || null; }); }, function () { fail(); loadLang(); });
    }
    if (t.type === 'file' && t.files[0]) {
      takeFile(t.files[0]);
    }
  });
  // an image, kept on the server
  function send(blob) {
    return new Promise(function (yes, no) { var r = new FileReader(); r.onload = function () { yes(String(r.result).split(',')[1]); }; r.onerror = no; r.readAsDataURL(blob); })
      .then(function (b64) { return api('POST', 'Blackfrost/logo', b64); }).then(function (x) { C.logo = 'image'; C.logoUrl = x.url; });
  }
  function takeFile(f) {
    if (f.size > 524288) return Dashboard.alert(L('Image trop lourde : 512 Ko au plus.', 'Image too large: 512 KB at most.'));
    send(f).then(change, function () { Dashboard.alert(L('Image refusée : PNG, JPEG, WebP ou SVG.', 'Image refused: PNG, JPEG, WebP or SVG.')); });
  }
  // a link can expire (Discord's do within a day): keep a copy when the site lets the browser read the image
  function copyLink() {
    var u = C.logoUrl;
    if (C.logo !== 'image' || !/^https?:/.test(u)) return Promise.resolve(false);
    return fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
      if (b.size > 524288 || C.logoUrl !== u) throw 0;
      return send(b);
    }).then(function () { return true; }, function () { return false; });
  }
  function imageIn(dt) { return dt && [].filter.call(dt.files || [], function (f) { return /^image\//.test(f.type); })[0]; }
  function onLogo() { return S.tab === 'look' && C.logo === 'image'; }
  root.addEventListener('dragover', function (e) { if (onLogo()) e.preventDefault(); });
  root.addEventListener('drop', function (e) { var f = onLogo() && imageIn(e.dataTransfer); if (onLogo()) e.preventDefault(); if (f) takeFile(f); });
  D.addEventListener('paste', function (e) { var f = root.isConnected && onLogo() && imageIn(e.clipboardData); if (f) { e.preventDefault(); takeFile(f); } });
  function wheelAt(e, w) {
    var b = w.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    S.hue = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    C.accent = toHex(S.hue, Math.min(1, Math.sqrt(x * x + y * y) / (b.width / 2)), Math.max(0.2, root.querySelector('[data-act="light"]').value / 100)); touched();
  }
  root.addEventListener('pointerdown', function (e) { var w = e.target.closest('.wheel'); if (w) { try { w.setPointerCapture(e.pointerId); } catch (x) {} wheelAt(e, w); } });
  root.addEventListener('pointermove', function (e) { var w = e.target.closest && e.target.closest('.wheel'); if (w && e.buttons) wheelAt(e, w); });
  root.addEventListener('keydown', function (e) {
    if (!e.target.classList.contains('wheel') || !/^Arrow/.test(e.key)) return;
    e.preventDefault(); var h = toHsv(C.accent); if (h[1] >= 0.02) S.hue = h[0];
    if (e.key === 'ArrowLeft') S.hue = (S.hue + 355) % 360; if (e.key === 'ArrowRight') S.hue = (S.hue + 5) % 360;
    C.accent = toHex(S.hue, Math.max(0, Math.min(1, h[1] + (e.key === 'ArrowUp' ? 0.05 : e.key === 'ArrowDown' ? -0.05 : 0))), h[2]); touched();
  });

  var back = null;
  try { back = JSON.parse(sessionStorage.getItem('bf-set')); sessionStorage.removeItem('bf-set'); } catch (x) {}
  if (back) { S.tab = back.tab; S.find = back.find || ''; S.saved = !!back.saved; }
  // this browser still runs a loader kept from before (a proxy can impose hours): take the server's, once
  (function () {
    var b = window.__bfBoot, now = Date.now(), last = 0, cfg = b && Object.assign({}, b.cfg, { tz: undefined });
    try { last = +sessionStorage.getItem('bf-fresh') || 0; } catch (x) {}
    if (st.mode === 'off' ? !b : b && b.mode === st.mode && b.id === st.theme.id && JSON.stringify(cfg) === JSON.stringify(st.settings || {})) return;
    if (now - last < 60000) return;
    try { sessionStorage.setItem('bf-fresh', now); } catch (x) { return; }
    again();
  })();
  take(); paint();
  copyLink().then(function (done) { if (done) change(); });   // a link saved earlier
  if (S.tab === 'lang') loadLang();
  if (back && back.y) setTimeout(function () { window.scrollTo(0, back.y); }, 60);
  ApiClient.getUserViews({}, ApiClient.getCurrentUserId()).then(function (r) { S.views = r.Items || []; paint(); }, fail);
};
