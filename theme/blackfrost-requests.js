/* =====================================================================
   BLACKFROST · "Request content" page (Jellyfin 12.4, computer, TV and phone)
   Address: #/search?bf=request, drawn in Jellyfin's own Search page, whose content is hidden there: the router, the
   remote's navigation and "back" work as on any page. Needs the plugin's API Blackfrost/Requests (plugin 1.1.0).
     · search TMDB, ask for a film, or for seasons of a series
     · each title has its page, #/search?bf=request&t=movie-335984, laid out as Jellyfin's
     · what everybody asked for; each person removes or changes their own requests
     · what arrives in the library leaves the list by itself (server side)
   Styling: blackfrost.css, section "REQUESTS"
   ===================================================================== */
(function () {
  'use strict';
  if (window.__bfRq || !(window.__bfCfg || {}).req) return;
  window.__bfRq = true;
  var D = document, H = D.documentElement, IMG = 'https://image.tmdb.org/t/p/';
  var STR = {
    fr: {
      title: 'Demander du contenu', short: 'Demander', ph: 'Titre d’un film ou d’une série', phS: 'Film ou série', field: 'Titre d’un film ou d’une série', clear: 'Effacer',
      type: 'Type', all: 'Tout', movies: 'Films', series: 'Séries', movie: 'Film', serie: 'Série', waiting: 'En attente', none: 'Aucun titre trouvé', noType: 'Rien de ce type', down: 'TMDB ne répond pas', retry: 'Réessayer',
      failed: 'La demande n’est pas passée', busy: 'Recherche en cours', ask: 'Demander', have: 'Déjà disponible', partly: 'En partie disponible', nextS: 'Saison {n} manquante', nextSoon: 'Saison {n} à venir', asked: 'Déjà demandé', mine: 'Demandé par toi', by: 'Demandé par {n}', gone: 'un compte supprimé',
      drop: 'Retirer la demande', dropAll: 'Retirer pour tout le monde', edit: 'Modifier les saisons', added: 'Demande ajoutée', saved: 'Demande modifiée', dropped: 'Demande retirée', undo: 'Annuler', open: 'Ouvrir',
      season: 'Saison {n}', seasons: 'Saisons {n}', to: ' à ', specials: 'Épisodes spéciaux', spShort: 'spéciaux', every: 'Toutes les saisons', eps: '{n} épisodes', ep: '1 épisode', here: 'Disponible', partOf: '{a} sur {b} disponibles', soon: 'À venir',
      askN: 'Demander {n} saisons', ask1: 'Demander 1 saison', askAll: 'Demander toutes les saisons', askS: 'Demander', save: 'Enregistrer', nothing: 'Aucune saison à demander', close: 'Fermer',
      likeH: 'Est-ce le même titre ?', likeNew: 'Ta demande', likeHave: 'Déjà disponible', likeAsked: 'Déjà demandé', same: 'C’est le même', other: 'Demander quand même', dupHave: 'Déjà disponible : {n}', dupAsked: 'Déjà demandé : {n}', full: 'La liste des demandes est pleine', missing: 'TMDB n’a plus ce titre',
      now: 'à l’instant', you: '{n} (toi)', trailer: 'Bande-annonce', director: 'Réalisation', creator: 'Création', writers: 'Scénario', studio: 'Studio', network: 'Diffusion', genres: 'Genres', original: 'Titre original', cast: 'Distribution', seasonsH: 'Saisons', h: ' h ', min: ' min',
      page: 'Voir la fiche', askedBy: 'Demandé par', assign: 'Attribuer la demande', assignTo: 'Attribuer à un autre compte', assigned: 'Demande attribuée à {n}', findUser: 'Rechercher un compte', assignTip: 'Clic droit : attribuer', viewP: 'Affiches', viewT: 'Vignettes', view: 'Affichage', prev: 'Page précédente', next: 'Page suivante', pages: 'Pages', pageOf: 'Page {a} sur {b}',
      sort: 'Tri', byAdded: 'Ajouts récents', addedS: 'Récents', byDate: 'Date de sortie', dateS: 'Date', desc: 'Ordre décroissant (inverser)', asc: 'Ordre croissant (inverser)'
    },
    en: {
      title: 'Request content', short: 'Request', ph: 'Title of a film or a series', phS: 'Film or series', field: 'Title of a film or a series', clear: 'Clear',
      type: 'Type', all: 'All', movies: 'Movies', series: 'Shows', movie: 'Movie', serie: 'Show', waiting: 'Waiting', none: 'No title found', noType: 'Nothing of this type', down: 'TMDB does not answer', retry: 'Try again',
      failed: 'The request did not go through', busy: 'Searching', ask: 'Request', have: 'Already available', partly: 'Partly available', nextS: 'Season {n} missing', nextSoon: 'Season {n} upcoming', asked: 'Already requested', mine: 'Requested by you', by: 'Requested by {n}', gone: 'a deleted account',
      drop: 'Remove the request', dropAll: 'Remove for everyone', edit: 'Change the seasons', added: 'Request added', saved: 'Request changed', dropped: 'Request removed', undo: 'Undo', open: 'Open',
      season: 'Season {n}', seasons: 'Seasons {n}', to: ' to ', specials: 'Specials', spShort: 'specials', every: 'All seasons', eps: '{n} episodes', ep: '1 episode', here: 'Available', partOf: '{a} of {b} available', soon: 'Upcoming',
      askN: 'Request {n} seasons', ask1: 'Request 1 season', askAll: 'Request all seasons', askS: 'Request', save: 'Save', nothing: 'No season to request', close: 'Close',
      likeH: 'Is it the same title?', likeNew: 'Your request', likeHave: 'Already available', likeAsked: 'Already requested', same: 'It is the same', other: 'Request anyway', dupHave: 'Already available: {n}', dupAsked: 'Already requested: {n}', full: 'The list of requests is full', missing: 'TMDB no longer has this title',
      now: 'just now', you: '{n} (you)', trailer: 'Trailer', director: 'Director', creator: 'Created by', writers: 'Writers', studio: 'Studio', network: 'Network', genres: 'Genres', original: 'Original title', cast: 'Cast', seasonsH: 'Seasons', h: 'h ', min: 'm',
      page: 'See its page', askedBy: 'Requested by', assign: 'Assign the request', assignTo: 'Assign to another account', assigned: 'Request assigned to {n}', findUser: 'Find an account', assignTip: 'Right click: assign', viewP: 'Posters', viewT: 'Thumbnails', view: 'View', prev: 'Previous page', next: 'Next page', pages: 'Pages', pageOf: 'Page {a} of {b}',
      sort: 'Sort', byAdded: 'Date added', addedS: 'Added', byDate: 'Release date', dateS: 'Date', desc: 'Descending (reverse)', asc: 'Ascending (reverse)'
    }
  };
  function lang() {
    var s = null;
    try { var u = me(); s = localStorage.getItem(u ? u + '-language' : 'language'); } catch (e) { s = null; }
    return s || D.documentElement.getAttribute('data-culture') || navigator.language || 'en';
  }
  function T(k, o) {
    var v = STR[/^fr\b/i.test(lang()) ? 'fr' : 'en'][k];
    return o == null ? v : typeof o === 'object' ? v.replace(/\{(\w)\}/g, function (m, x) { return o[x]; }) : v.replace('{n}', o);
  }
  function me() { return window.ApiClient && ApiClient.getCurrentUserId && ApiClient.getCurrentUserId(); }
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ic(d, w) { return '<svg class="bf-ic" viewBox="0 0 24 24" aria-hidden="true"' + (w ? ' style="stroke-width:' + w + '"' : '') + '>' + d + '</svg>'; }
  var I = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', pen: '<path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3"/>', dash: '<path d="M6 12h12"/>',
    film: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M7.5 5v14M16.5 5v14M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4"/>'
  };
  function phone() { return H.classList.contains('layout-mobile'); }
  function tv() { return H.classList.contains('layout-tv') || H.classList.contains('bf-tv'); }
  var REQ = '#/search?bf=request';
  function wanted() { var m = here() && /[?&]t=(movie|series)-(\d+)/.exec(location.hash); return m ? m[1] + ':' + m[2] : ''; }   // the title whose page is open
  function here() { return /^#\/search\?(?:.*&)?bf=request/.test(location.hash); }

  /* ---------- server ---------- */
  function api(method, path, q, body) {
    var o = { type: method, url: ApiClient.getUrl('Blackfrost/Requests' + path, q || {}) };
    if (method !== 'DELETE') o.dataType = 'json';
    if (body) { o.data = JSON.stringify(body); o.contentType = 'application/json'; }
    return ApiClient.ajax(o);
  }

  /* ---------- state: kept while the app runs, so coming back from a title finds the search as it was ---------- */
  var S = { q: '', kind: 'all', found: null, phase: '', no: 0, list: null, listNo: 0, box: null, t: 0, busy: {}, user: '', cur: '', y: 0, one: null, oneNo: 0, page: 1 };
  function key(v) { return v.Kind + ':' + v.Id; }
  function pick(k) { return S.one && S.one.d && S.cur === k ? S.one.d.Title : (S.found || []).filter(function (x) { return key(x) === k; })[0]; }
  function asked(k) { return (S.list || []).filter(function (x) { return key(x) === k; })[0]; }

  function loadList() {
    var no = ++S.listNo;
    return api('GET', '', { lang: lang() }).then(function (r) { if (no === S.listNo) { S.list = r || []; paint(); } }, function () { if (no === S.listNo && !S.list) { S.list = []; paint(); } });
  }
  function loadOne() {
    var k = S.cur, no = ++S.oneNo, p = k.split(':');
    if (!k) return;
    if (!S.one || S.one.k !== k) S.one = { k: k };
    return api('GET', '/Title/' + p[0] + '/' + p[1], { lang: lang() }).then(function (r) { if (no === S.oneNo) { S.one = { k: k, d: r }; paint(); } },
      function (e) { if (no === S.oneNo && !S.one.d) { S.one = { k: k, bad: e && e.status === 404 ? 'missing' : 'down' }; paint(); } });
  }
  function search(now) {
    clearTimeout(S.t);
    var q = S.q.trim(), no = ++S.no;
    if (!q) { S.found = null; S.phase = ''; paint(); loadList(); return; }
    S.t = setTimeout(function () {
      var slow = setTimeout(function () { if (no === S.no && now !== 'quiet') { S.phase = 'busy'; paint(); } }, S.found ? 500 : 120);
      api('GET', '/Search', { q: q.slice(0, 200), lang: lang() }).then(function (r) {
        clearTimeout(slow); if (no !== S.no) return;
        S.found = r || []; S.phase = 'done'; paint(); if (now !== 'quiet') window.scrollTo(0, 0);
      }, function () { clearTimeout(slow); if (no !== S.no || now === 'quiet') return; S.found = null; S.phase = 'down'; paint(); });
    }, now ? 0 : 320);
  }

  /* ---------- words ---------- */
  function seasonsText(l) {
    var n = (l || []).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; }), out = [], i = 0, j;
    while (i < n.length) { j = i; while (n[j + 1] === n[j] + 1) j++; if (j - i > 1) out.push(n[i] + T('to') + n[j]); else while (i <= j) out.push(n[i++]); i = j + 1; }
    var sp = (l || []).indexOf(0) >= 0;
    if (!n.length) return sp ? T('specials') : '';
    return T(n.length > 1 ? 'seasons' : 'season', out.join(', ')) + (sp ? ', ' + T('spShort') : '');
  }
  function ago(d) {
    var s = (Date.parse(d) - Date.now()) / 1000, u = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
    for (var i = 0; i < u.length; i++) if (-s >= u[i][1]) { try { return new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' }).format(Math.round(s / u[i][1]), u[i][0]); } catch (e) { return new Date(d).toLocaleDateString(); } }
    return T('now');
  }
  function who(p) { return p.Id === me() ? T('mine') : T('by', p.Name || T('gone')); }
  function named(v) { return v.Name + (v.Year ? ' (' + v.Year + ')' : ''); }

  /* ---------- pieces ---------- */
  function poster(path, name) {
    var size = innerWidth < 600 || (window.devicePixelRatio || 1) < 1.3 ? 'w342' : 'w500';
    return '<span class="bf-rq-no">' + ic(I.film, 1.4) + '</span>' + (path ? '<img alt="" loading="lazy" decoding="async" src="' + IMG + size + esc(path) + '">' : '');
  }
  // the two looks, as the libraries': posters, or wide thumbnails. Kept per account on this device
  function thumb() { if (S.look == null) try { S.look = localStorage.getItem('bf-rq-view-' + me()) || ''; } catch (e) { S.look = ''; } return S.look === 'thumb'; }
  function picture(v) {
    if (!thumb()) return poster(v.Poster);
    var size = (window.devicePixelRatio || 1) < 1.3 ? 'w500' : 'w780';
    return '<span class="bf-rq-no">' + ic(I.film, 1.4) + '</span>' + (v.Backdrop || v.Poster ? '<img alt="" loading="lazy" decoding="async" src="' + IMG + size + esc(v.Backdrop || v.Poster) + '">' : '');
  }
  // the order of the list, as the libraries': by request (when asked) or by release, either way round. Kept per account on this device
  function sort() {
    if (!S.sort) { var o = null; try { o = JSON.parse(localStorage.getItem('bf-rq-sort-' + me())); } catch (e) {} S.sort = { k: o && o.k === 'date' ? 'date' : 'added', up: !!(o && o.up) }; }
    return S.sort;
  }
  function setSort(k) {   // null: the other way round. Another sort starts with the newest, as in the libraries
    var o = sort(); S.sort = k ? { k: k, up: k === o.k && o.up } : { k: o.k, up: !o.up }; S.page = 1;
    try { localStorage.setItem('bf-rq-sort-' + me(), JSON.stringify(S.sort)); } catch (e) {}
    paint();
  }
  function askedAt(v) { return Math.max.apply(null, [0].concat(v.People.map(function (p) { return Date.parse(p.At) || 0; }))); }
  function released(v) { return Date.parse(v.Date || '') || (v.Year ? Date.UTC(v.Year, 0, 1) : 0); }   // plugin before 1.2.1: the year alone
  function sorted(l) {
    var o = sort(), by = o.k === 'date' ? released : askedAt, way = o.up ? 1 : -1;
    return l.map(function (v, i) { return { v: v, n: by(v), a: askedAt(v), i: i }; }).sort(function (x, y) {
      if (!x.n !== !y.n) return x.n ? -1 : 1;   // no date yet: last, both ways
      return (x.n - y.n) * way || y.a - x.a || x.i - y.i;
    }).map(function (x) { return x.v; });
  }
  function sortBar() {
    var o = sort(), s = phone();
    return '<div class="bf-ts-seg bf-rq-so" role="group" aria-label="' + T('sort') + '">' + [['date', 'byDate', 'dateS'], ['added', 'byAdded', 'addedS']].map(function (x) {
      return '<button type="button" data-a="sort" data-v="' + x[0] + '" aria-pressed="' + (o.k === x[0]) + '"' + (s ? ' aria-label="' + T(x[1]) + '"' : '') + '>' + T(x[s ? 2 : 1]) + '</button>';
    }).join('') + '<button type="button" class="dir" data-a="turn" title="' + T(o.up ? 'asc' : 'desc') + '" aria-label="' + T(o.up ? 'asc' : 'desc') + '">' + ic(o.up ? '<path d="M12 19V5M6 11l6-6 6 6"/>' : '<path d="M12 5v14M6 13l6 6 6-6"/>', 2) + '</button></div>';
  }
  function named2(p) { var n = p.Name || T('gone'); return p.Id === me() ? T('you', n) : n; }
  function since(p, film) { return ago(p.At) + (film || !(p.Seasons || []).length ? '' : ' · ' + seasonsText(p.Seasons)); }
  function face(p, sub, admin) {
    var h = 0, s = p.Name || '?', i;
    for (i = 0; i < p.Id.length; i++) h = (h * 31 + p.Id.charCodeAt(i)) % 360;
    var src = p.Image ? ApiClient.getUrl('UserImage', { userId: p.Id, tag: p.Image }) : '';
    // an administrator gives the request to another account
    var in_ = esc(s.charAt(0).toUpperCase()) + (src ? '<img alt="" src="' + esc(src) + '">' : ''), at = ' data-tip="' + esc(named2(p)) + '" data-sub="' + esc(sub || '') + '" style="background-color:hsl(' + h + ' 45% 36%)"';
    // by a right click (a long press, a remote's OK)
    if (admin) at += ' data-u="' + p.Id + '"';
    return admin && tv() ? '<button type="button" class="bf-rq-f" data-a="assign" aria-label="' + esc(who(p) + '. ' + T('assignTo')) + '"' + at + '>' + in_ + '</button>' : '<span class="bf-rq-f" role="img" aria-label="' + esc(who(p) + (sub ? ', ' + sub : '')) + '"' + at + '>' + in_ + '</span>';
  }
  // TV: one stop per title for the remote, its page has the buttons
  function btn(a, icon, label, cls) { return tv() ? mark(icon, label, cls) : '<button type="button" class="bf-rq-b' + (cls ? ' ' + cls : '') + '" data-a="' + a + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + ic(I[icon], 2.2) + '</button>'; }
  function mark(icon, label, cls) { return '<span class="bf-rq-b bf-rq-m' + (cls ? ' ' + cls : '') + '" role="img" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + ic(I[icon], 2.2) + '</span>'; }

  var SPIN = '<button type="button" class="bf-rq-b bf-rq-w" data-a="busy" aria-busy="true"><i></i></button>';   // still a button: the remote's focus stays there
  // on the server already: Jellyfin's page; else the title's own, laid out the same
  function href(v) { return v.State === 'have' && v.Item ? '#/details?id=' + v.Item + '&serverId=' + ApiClient.serverId() : REQ + '&t=' + v.Kind + '-' + v.Id; }
  function link(v, pic) { return '<a class="bf-rq-l" href="' + href(v) + '" aria-label="' + esc(v.Name) + ' : ' + T(v.State === 'have' && v.Item ? 'open' : 'page') + '">' + pic + '</a>'; }
  function name(v) { return '<b title="' + esc(v.Name) + '"><a href="' + href(v) + '" tabindex="-1">' + esc(v.Name) + '</a></b>'; }
  // a poster of the results
  function foundCard(v) {
    var k = key(v), a = asked(k), film = v.Kind === 'movie', st = v.State, on, line = [T(film ? 'movie' : 'serie'), v.Year].filter(Boolean).join(' · '), cls = '';
    if (S.busy[k]) on = SPIN;
    else if (st === 'have') { on = mark('check', T('have'), 'ok'); line = T('have'); cls = ' dim ok'; }
    else if (a && a.Mine && (film || st === 'asked')) { on = btn(film ? 'drop' : 'seasons', film ? 'clock' : 'pen', film ? T('drop') : T('edit')); line = T('mine'); cls = ' dim'; }
    else if (st === 'asked') { on = film ? mark('clock', T('asked')) : btn('seasons', 'clock', T('asked')); line = T('asked'); cls = ' dim'; }
    else { on = btn(film ? 'add' : 'seasons', 'plus', T('ask') + ' : ' + v.Name, 'go'); if (a) line = T('asked') + ' : ' + seasonsText(a.Seasons).toLowerCase(); else if (v.Partly) { line = v.Next ? T(v.NextSoon ? 'nextSoon' : 'nextS', v.Next) : T('partly'); cls = ' part'; } }
    var pic = picture(v);
    return '<article class="bf-rq-c' + cls + '" data-k="' + k + '"><div class="bf-rq-p">' +
      link(v, pic) + '<span class="bf-rq-sh"></span>' + on + '</div>' + name(v) + '<small title="' + esc(line) + '">' + esc(line) + '</small></article>';
  }
  // a poster of the list
  function askedCard(v) {
    var film = v.Kind === 'movie', line = film ? [T('movie'), v.Year].filter(Boolean).join(' · ') : seasonsText(v.Seasons), on = '';
    if (S.busy[key(v)]) on = SPIN;
    else {
      if (!film && v.Mine) on += btn('seasons', 'pen', T('edit'));
      if (v.Mine && (film || !phone())) on += btn('drop', 'x', T('drop'));   // phone: the button is in the seasons' window
      else if (!v.Mine && v.Admin) on += btn('dropall', 'x', T('dropAll'));
    }
    return '<article class="bf-rq-c' + (film ? '' : ' s') + '" data-k="' + key(v) + '"><div class="bf-rq-p">' + link(v, picture(v)) + '<span class="bf-rq-sh"></span><span class="bf-rq-fs">' + v.People.slice(0, 3).map(function (p) { return face(p, since(p, film), v.Admin); }).join('') +
      '</span><span class="bf-rq-bs">' + on + '</span></div>' + name(v) + '<small title="' + esc(line) + '">' + esc(line) + '</small></article>';
  }

  /* ---------- the page ---------- */
  function build() {
    var b = S.box = el('section', 'bf-rq');
    b.setAttribute('aria-label', T('title'));
    b.innerHTML = '<h1></h1><div class="bf-rq-bar">' + ic(I.search, 2) + '<input type="text" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="200" aria-label="' + T('field') + '" placeholder="' + T(phone() ? 'phS' : 'ph') + '"><button type="button" data-a="clear" title="' + T('clear') + '" aria-label="' + T('clear') + '">' + ic(I.x, 2) + '</button></div>' +
      '<div class="bf-rq-body"></div><div class="bf-rq-one"></div>';
    var i = b.querySelector('input');
    i.value = S.q;
    i.addEventListener('input', function () { S.q = i.value; search(); head(); });
    i.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); search(true); if (phone()) i.blur(); }
      if (e.key === 'Escape' && S.q) { e.preventDefault(); e.stopPropagation(); clear(); }
    });
    b.addEventListener('click', click);
    // administrators: a right click on a face, or a long press (Android sends the same event; iOS does not)
    var hold = 0, menu = function (e) { var f = e.target.closest && e.target.closest('.bf-rq-f[data-u]'); if (!f) return false; var c = f.closest('.bf-rq-c'), k = c ? c.dataset.k : S.cur; if (e.preventDefault) e.preventDefault(); tip(); if (!W.box) assign(asked(k), f.dataset.u); return true; };
    b.addEventListener('contextmenu', menu);
    b.addEventListener('pointerdown', function (e) { S.touch = e.pointerType !== 'mouse'; clearTimeout(hold); if (S.touch) hold = setTimeout(function () { menu({ target: e.target }); }, 550); }, true);
    ['pointerup', 'pointercancel', 'pointermove'].forEach(function (n) { b.addEventListener(n, function (e) { if (n !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(hold); }, true); });
    b.addEventListener('error', function (e) { if (e.target.nodeName === 'IMG') e.target.remove(); }, true);   // no picture: the letter or the film below it
    return b;
  }
  function clear() { S.q = ''; S.kind = 'all'; S.page = 1; var i = S.box.querySelector('input'); i.value = ''; search(true); i.focus(); }
  function head() {
    var b = S.box, alone = !S.q.trim() && !(S.list || []).length;
    b.classList.toggle('alone', alone); b.classList.toggle('q', !!S.q.trim());
    var h = b.querySelector('h1'), t = T(phone() && !alone ? 'short' : 'title');
    if (h.textContent !== t) h.textContent = t;
  }
  function paint() {
    var b = S.box; if (!b) return;
    b.classList.toggle('title', !!S.cur);
    if (S.cur) return paintOne();
    head();
    var body = b.querySelector('.bf-rq-body'), q = S.q.trim(), h = '', bones = '';
    b.classList.toggle('wait', !S.list && !q);   // where the field goes depends on the list
    if (S.first && (S.list || q)) { S.first = false; b.querySelector('input').focus({ preventScroll: true }); }
    for (var i = 0; i < 14; i++) bones += '<div class="bf-rq-c bone"><div class="bf-rq-p"></div><b></b></div>';
    if (q) {
      var l = S.found || [], shown = l.filter(function (v) { return S.kind === 'all' || v.Kind === S.kind; });
      if (S.phase === 'down') h = '<div class="bf-rq-msg" role="alert"><p>' + T('down') + '</p><button type="button" class="bf-rq-go" data-a="retry">' + T('retry') + '</button></div>';
      else if (S.phase === 'busy') h = tabs() + '<div class="bf-rq-g" role="status" aria-label="' + T('busy') + '">' + bones + '</div>';
      else if (S.found && !shown.length) h = (l.length ? tabs() : '') + '<div class="bf-rq-msg" role="status"><p>' + T(l.length ? 'noType' : 'none') + '</p></div>';
      else if (S.found) h = tabs(1) + '<div class="bf-rq-g">' + shown.map(foundCard).join('') + '</div>';
    } else if ((S.list || []).length) {
      var w = sorted(S.list.filter(function (v) { return S.kind === 'all' || v.Kind === S.kind; }));
      var size = pageSize(), n = size ? Math.max(1, Math.ceil(w.length / size)) : 1; S.page = Math.min(n, Math.max(1, S.page));
      var h2 = '<h2>' + T('waiting') + '<span>' + w.length + '</span></h2>';
      h = tabs(n, true) + (phone() ? '<div class="bf-rq-hd">' + h2 + sortBar() + '</div>' : h2) + (w.length ? '<div class="bf-rq-g">' + (size ? w.slice((S.page - 1) * size, S.page * size) : w).map(askedCard).join('') + '</div>' + (n > 1 ? '<div class="bf-rq-ft">' + pager(n) + '</div>' : '') : '<div class="bf-rq-msg" role="status"><p>' + T('noType') + '</p></div>');
    }
    b.classList.toggle('thumb', thumb());
    if (body.__h === h) return;
    // the pictures already there stay: only the cards that changed are replaced
    var a = D.activeElement, keep = a && body.contains(a) ? focusKey(a) : null, old = body.querySelector('.bf-rq-g'), tmp = el('div', '', h), neu = tmp.querySelector('.bf-rq-g'), had = {};
    body.__h = h;
    if (old && neu) {
      [].forEach.call(old.children, function (c) { if (c.dataset.k) had[c.dataset.k] = c; });
      [].forEach.call([].slice.call(neu.children), function (c) {
        var o = had[c.dataset.k]; if (!o) return;
        if (o.__h === c.outerHTML) { neu.replaceChild(o, c); return; }
        var p = o.querySelector('.bf-rq-no + img'), n = c.querySelector('.bf-rq-no + img');
        c.__h = c.outerHTML; c.classList.add('still');
        if (p && n && p.getAttribute('src') === n.getAttribute('src')) n.parentNode.replaceChild(p, n);
      });
    }
    [].forEach.call(tmp.querySelectorAll('.bf-rq-c'), function (c) { if (!c.__h) c.__h = c.outerHTML; });
    body.textContent = '';
    while (tmp.firstChild) body.appendChild(tmp.firstChild);
    if (keep) { var n = [].filter.call(body.querySelectorAll('button,a'), function (x) { return focusKey(x) === keep; })[0] || near(keep); if (n) n.focus({ preventScroll: true }); }
  }
  function focusKey(e) { var c = e.closest('.bf-rq-c'); return c ? c.dataset.k + (e.dataset.u || '') + (e.nodeName === 'A' ? 'a' : '') : (e.dataset.a || '') + (e.dataset.v || ''); }
  function near() { return S.box.querySelector('.bf-rq-g button') || S.box.querySelector('input'); }
  // as many as on a library's page: Jellyfin's own setting (Settings > Display), 100 unless changed, 0: all on one page
  function pageSize() { var n; try { n = parseInt(localStorage.getItem(me() + '-libraryPageSize'), 10); } catch (e) {} return n === 0 ? 0 : n > 0 ? n : 100; }
  function pager(n) {
    var b = function (a, d, label, off) { return '<button type="button" data-a="page" data-v="' + a + '" title="' + label + '" aria-label="' + label + '"' + (off ? ' disabled' : '') + '>' + ic(d, 2) + '</button>'; };
    return '<div class="bf-ts-seg bf-rq-pg" role="group" aria-label="' + T('pages') + '">' + b(-1, '<path d="M14.5 6 8.5 12l6 6"/>', T('prev'), S.page <= 1) + '<span aria-label="' + T('pageOf', { a: S.page, b: n }) + '">' + S.page + '\u2009/\u2009' + n + '</span>' + b(1, '<path d="m9.5 6 6 6-6 6"/>', T('next'), S.page >= n) + '</div>';
  }
  function tabs(n, list) {
    var t = thumb(), look = [['', 'viewP', '<rect x="4" y="4" width="6.6" height="16" rx="1.8"/><rect x="13.4" y="4" width="6.6" height="16" rx="1.8"/>', !t], ['thumb', 'viewT', '<rect x="3.5" y="4.5" width="17" height="6.4" rx="1.8"/><rect x="3.5" y="13.1" width="17" height="6.4" rx="1.8"/>', t]].map(function (x) {
      return '<button type="button" data-a="look" data-v="' + x[0] + '" title="' + T(x[1]) + '" aria-label="' + T(x[1]) + '" aria-pressed="' + x[3] + '">' + ic(x[2], 1.9) + '</button>';
    }).join('');
    return '<div class="bf-rq-tl"><div class="bf-ts-seg bf-rq-tabs" role="group" aria-label="' + T('type') + '">' + [['all', 'all'], ['movie', 'movies'], ['series', 'series']].map(function (t) {
      return '<button type="button" data-a="kind" data-v="' + t[0] + '" aria-pressed="' + (S.kind === t[0]) + '">' + T(t[1]) + '</button>';
    }).join('') + '</div>' + (list && !phone() ? sortBar() : '') + (n ? '<span class="gr"></span>' + (n > 1 ? pager(n) : '') + '<div class="bf-ts-seg bf-rq-vw" role="group" aria-label="' + T('view') + '">' + look + '</div>' : '') + '</div>';
  }
  function click(e) {
    var t = e.target.closest('[data-a]'), f = !t && e.target.closest('.bf-rq-c .bf-rq-f');
    if (f && !S.touch) { location.hash = f.closest('.bf-rq-c').querySelector('.bf-rq-l').getAttribute('href'); return; }   // a face is part of the poster
    if (!t) return;
    var a = t.dataset.a, c = t.closest('.bf-rq-c'), k = c && c.dataset.k || S.cur;
    if (a === 'clear') return clear();
    if (a === 'retry') return search(true);
    if (a === 'kind') { S.kind = t.dataset.v; S.page = 1; return paint(); }
    if (a === 'page') { S.page += +t.dataset.v; paint(); return window.scrollTo(0, 0); }
    if (a === 'sort') return setSort(t.dataset.v);
    if (a === 'turn') return setSort(null);
    if (a === 'look') { S.look = t.dataset.v; try { localStorage.setItem('bf-rq-view-' + me(), S.look); } catch (x) {} return paint(); }
    if (a === 'add') return ask(pick(k));
    if (a === 'assign') return assign(asked(k), t.dataset.u);
    if (a === 'again') { S.one = null; paint(); return loadOne(); }
    if (a === 'drop' || a === 'dropall') return drop(asked(k), a === 'dropall');
    if (a === 'seasons') return seasons(pick(k) || asked(k));
  }

  /* ---------- asking, removing ---------- */
  function busy(k, on) { if (on) S.busy[k] = 1; else delete S.busy[k]; paint(); }
  // after a change: the list, and the state of the titles shown
  function refresh() { var l = loadList(); if (S.cur) l = Promise.all([l, loadOne()]); if (S.q.trim() && S.found) search('quiet'); return l; }
  function send(v, list, anyway) { return api('POST', '', null, { Kind: v.Kind, Id: v.Id, Seasons: list || [], Anyway: !!anyway, Lang: lang() }); }
  function ask(v, list, anyway) {
    if (!v || S.busy[key(v)]) return;
    var k = key(v), was = asked(k), before = was && was.Mine ? was.MySeasons : null;
    busy(k, true);
    return send(v, list, anyway).then(function (r) {
      var s = r.Status, x = r.Twin;
      if (s === 'ok') {
        if (v.Kind === 'movie' && v.State) v.State = 'asked';
        return refresh().then(function () {
          busy(k, false);
          toast(T(before ? 'saved' : 'added'), T('undo'), function () { return before ? send(v, before).then(refresh) : api('DELETE', '/' + v.Kind + '/' + v.Id).then(refresh); }, true);
        });
      }
      busy(k, false);
      if (s === 'like') return like(v, list, x);
      if (s === 'have') { v.State = 'have'; if (r.Item || (x && x.Item)) v.Item = r.Item || x.Item; paint(); return toast(x ? T('dupHave', named(x)) : T('have')); }
      if (s === 'asked') { if (!x) return refresh(); v.State = 'asked'; paint(); return toast(T('dupAsked', named(x))); }
      toast(T(s === 'full' ? 'full' : s === 'none' ? 'nothing' : 'missing')); refresh();
    }, function () { busy(k, false); toast(T('failed'), T('retry'), function () { ask(v, list, anyway); }); });
  }
  function drop(v, everyone) {
    if (!v || S.busy[key(v)]) return;
    var k = key(v), mine = v.MySeasons, can = v.Mine && (!everyone || v.People.length === 1), f = pick(k);
    busy(k, true);
    return api('DELETE', '/' + v.Kind + '/' + v.Id, everyone ? { everyone: true } : {}).then(null, function (e) { if (!e || e.status !== 404) throw e; }).then(function () {
      if (f && f.State === 'asked' && v.People.length === 1) f.State = 'can';
      return refresh().then(function () { busy(k, false); toast(T('dropped'), can ? T('undo') : null, function () { return send(v, mine).then(refresh); }, true); });
    }, function () { busy(k, false); toast(T('failed'), T('retry'), function () { drop(v, everyone); }); });
  }

  /* ---------- a short message at the foot, with one action ---------- */
  var TO = { el: null, t: 0 };
  function toast(text, act, fn, good) {
    clearTimeout(TO.t); if (TO.el) TO.el.remove();
    var b = TO.el = el('div', 'bf-rq-t', (good ? '<span class="ok">' + ic(I.check, 2.6) + '</span>' : '') + '<span>' + esc(text) + '</span>' + (act ? '<button type="button">' + esc(act) + '</button>' : ''));
    b.setAttribute('role', 'status');
    if (act) b.querySelector('button').addEventListener('click', function () { b.remove(); fn(); });
    D.body.appendChild(b);
    TO.t = setTimeout(function () { b.remove(); }, act ? 8000 : 5000);
    if (act && tv()) { var a = D.activeElement; if (!a || a === D.body) b.querySelector('button').focus({ preventScroll: true }); }
  }

  /* ---------- a window: closed by its cross, Escape, Back or a click beside it. No layer over the page on a computer
     (see "black squares" in blackfrost.js) ---------- */
  var W = { box: null };
  function win(label, cls) {
    shut(); if (TO.el) TO.el.remove();
    var b = W.box = el('div', 'bf-ts bf-rq-win' + (cls ? ' ' + cls : '')), v = W.veil = el('div', 'bf-ts-v');
    W.from = D.activeElement; W.key = W.from && S.box && S.box.contains(W.from) ? focusKey(W.from) : null;
    b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', label); b.tabIndex = -1;
    D.body.appendChild(v); D.body.appendChild(b);
    v.addEventListener('click', shut);
    b.addEventListener('command', function (e) { if (e.detail && e.detail.command === 'back') { e.preventDefault(); e.stopPropagation(); shut(); } });
    D.addEventListener('mousedown', out, true); D.addEventListener('click', out, true); window.addEventListener('keydown', keys, true);
    H.classList.add('bf-ts-on');
    return b;
  }
  function out(e) { if (!W.box || W.box.contains(e.target) || e.target === W.veil || (TO.el && TO.el.contains(e.target))) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'click') shut(); }
  function shut() {
    if (!W.box) return;
    D.removeEventListener('mousedown', out, true); D.removeEventListener('click', out, true); window.removeEventListener('keydown', keys, true);
    W.box.remove(); W.veil.remove(); W.box = null; W.no = (W.no || 0) + 1;
    H.classList.remove('bf-ts-on');
    var f = W.from && W.from.isConnected ? W.from : W.key && S.box && [].filter.call(S.box.querySelectorAll('button,a'), function (x) { return focusKey(x) === W.key; })[0];
    if (f) f.focus({ preventScroll: true });
  }
  function keys(e) {
    var b = W.box, a = D.activeElement; if (!b) return;
    var list = [].filter.call(b.querySelectorAll('button,a,input'), function (x) { return !x.disabled && x.offsetWidth; }), i = list.indexOf(a), stop = function () { e.preventDefault(); e.stopImmediatePropagation(); };
    if (/^(Escape|GoBack|BrowserBack)$/.test(e.key)) { stop(); return shut(); }
    if (e.key === 'Tab') { stop(); if (list.length) list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus(); return; }
    if (!/^Arrow/.test(e.key)) return;
    stop();
    var n = i < 0 ? list[0] : window.__bfNear ? window.__bfNear(a, e.key, list) : list[i + (/Down|Right/.test(e.key) ? 1 : -1)];
    if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }
  }
  function titleBar(v, sub) {
    return '<div class="bf-rq-wh"><span class="bf-rq-p">' + poster(v.Poster) + '</span><div><h2>' + esc(v.Name) + '</h2><p>' + esc(sub) + '</p></div><button type="button" class="bf-ts-x" data-w="close" title="' + T('close') + '" aria-label="' + T('close') + '">' + ic(I.x) + '</button></div>';
  }

  /* ---------- which seasons ---------- */
  function seasons(v) {
    if (!v || S.busy[key(v)]) return;
    var k = key(v), a = asked(k), mine = a && a.Mine ? a.MySeasons.slice() : null, no = W.no;
    busy(k, true);
    api('GET', '/Series/' + v.Id, { lang: lang() }).then(function (r) {
      busy(k, false);
      if (!here() || no !== W.no) return;
      var open = r.Seasons.filter(function (s) { return s.Mine || /^(can|part|soon)$/.test(s.State); }), main = open.filter(function (s) { return s.Number > 0 && s.State !== 'soon'; });
      if (!mine && open.length === 1 && r.Seasons.length === 1) return ask(v, [open[0].Number]);   // a single season: nothing to choose
      var sel = {}; (mine || []).forEach(function (n) { sel[n] = 1; });
      var left = open.filter(function (s) { return s.Number > 0; });
      if (!mine && left.length === 1) sel[left[0].Number] = 1;   // the only one missing: ticked
      var b = win(r.Name);
      b.innerHTML = titleBar(r, [T('serie'), r.Year].filter(Boolean).join(' · ')) +
        (main.length > 1 ? '<button type="button" class="bf-rq-s all" role="checkbox" data-w="all"><i>' + ic(I.check, 3) + ic(I.dash, 3) + '</i><b>' + T('every') + '</b></button>' : '') +
        '<div class="bf-ts-b bf-rq-sl">' + r.Seasons.map(row).join('') + '</div><div class="bf-ts-f">' + (mine ? '<button type="button" class="bf-rq-red" data-w="drop">' + T('drop') + '</button>' : '') + '<button type="button" class="bf-rq-go" data-w="ok"></button></div>';
      function chosen() { return Object.keys(sel).map(Number).filter(function (n) { return sel[n]; }).sort(function (x, y) { return x - y; }); }
      function look() {
        var c = chosen(), m = main.filter(function (s) { return sel[s.Number]; }).length, all = b.querySelector('[data-w="all"]'), ok = b.querySelector('[data-w="ok"]');
        [].forEach.call(b.querySelectorAll('[data-n]'), function (x) { x.setAttribute('aria-checked', !!sel[x.dataset.n]); });
        if (all) all.setAttribute('aria-checked', m === main.length ? 'true' : m ? 'mixed' : 'false');
        ok.disabled = !c.length || (mine && c.join() === mine.slice().sort(function (x, y) { return x - y; }).join());
        ok.textContent = mine ? T('save') : !open.length ? T('nothing') : !c.length ? T('askS') : main.length > 1 && m === main.length && c.length === m ? T('askAll') : c.length === 1 ? T('ask1') : T('askN', c.length);
      }
      b.addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        var w = t.dataset.w;
        if (w === 'close') return shut();
        if (w === 'drop') { shut(); return drop(a); }
        if (w === 'ok') { var c = chosen(); shut(); return ask(v, c); }
        if (w === 'all') { var on = main.some(function (s) { return !sel[s.Number]; }); main.forEach(function (s) { sel[s.Number] = on; }); }
        else if (t.dataset.n) sel[t.dataset.n] = !sel[t.dataset.n];
        look();
      });
      look();
      (tv() ? b.querySelector('button.bf-rq-s') || b.querySelector('.bf-ts-x') : b).focus({ preventScroll: true });
    }, function () { busy(k, false); toast(T('down'), T('retry'), function () { seasons(v); }); });
  }
  // "Season 3", or "Saison 3" in another language than the app's: the app's own word. A season with a name keeps it
  function seasonName(s) { return s.Number === 0 ? T('specials') : !s.Name || new RegExp('^\\D+ ' + s.Number + '$').test(s.Name) ? T('season', s.Number) : s.Name; }
  function row(s) {
    var name = seasonName(s), own = s.Name && s.Number > 0 && !/\d/.test(s.Name), free = s.Mine || /^(can|part|soon)$/.test(s.State);
    var info = [own ? T('season', s.Number) : '', s.State === 'soon' ? T('soon') : '', s.State === 'part' || (s.Have && s.State === 'asked') ? T('partOf', { a: s.Have, b: s.Episodes }) : s.Episodes ? (s.Episodes === 1 ? T('ep') : T('eps', s.Episodes)) : '', s.Year].filter(Boolean).join(' · ');
    var txt = '<b>' + esc(name) + '</b><small>' + esc(info) + '</small>';
    if (free) return '<button type="button" class="bf-rq-s" role="checkbox" data-n="' + s.Number + '"><i>' + ic(I.check, 3) + '</i>' + txt + '</button>';
    return '<div class="bf-rq-s off"><i class="' + (s.State === 'have' ? 'ok' : '') + '">' + ic(s.State === 'have' ? I.check : I.clock, 2.4) + '</i>' + txt + (s.By ? face(s.By, ago(s.By.At)) : '<em>' + T('here') + '</em>') + '</div>';
  }

  /* ---------- administrators: whose request it is ---------- */
  function assign(v, from) {
    if (!v) return;
    ApiClient.getUsers().then(function (l) {
      if (!here()) return;
      l = l.slice().sort(function (a, b) { return a.Name.localeCompare(b.Name); });
      var b = win(T('assign'), 'people');
      b.innerHTML = titleBar(v, T('assignTo')) + (l.length > 8 ? '<label class="bf-rq-fu">' + ic(I.search, 2) + '<input type="text" autocomplete="off" spellcheck="false" placeholder="' + T('findUser') + '" aria-label="' + T('findUser') + '"></label>' : '') +
        '<div class="bf-ts-b bf-rq-sl" role="radiogroup" aria-label="' + T('assign') + '">' + l.map(function (u) {
          var id = u.Id.replace(/-/g, '');
          return '<button type="button" class="bf-rq-s" role="radio" aria-checked="' + (id === from) + '" data-u="' + id + '">' + face({ Id: id, Name: u.Name, Image: u.PrimaryImageTag }) + '<b>' + esc(u.Name) + '</b><i>' + ic(I.check, 3) + '</i></button>';
        }).join('') + '</div>';
      b.addEventListener('error', function (e) { if (e.target.nodeName === 'IMG') e.target.remove(); }, true);
      var f = b.querySelector('.bf-rq-fu input');
      if (f) f.addEventListener('input', function () { var q = f.value.trim().toLowerCase(); [].forEach.call(b.querySelectorAll('[data-u]'), function (x) { x.hidden = x.textContent.toLowerCase().indexOf(q) < 0; }); });
      b.addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.dataset.w === 'close') return shut();
        var to = t.dataset.u, u = l.filter(function (x) { return x.Id.replace(/-/g, '') === to; })[0]; if (!u) return;
        shut();
        if (to === from) return;
        var both = v.People.some(function (p) { return p.Id === to; }), go = function (x, y) { return ApiClient.ajax({ type: 'POST', url: ApiClient.getUrl('Blackfrost/Requests/' + v.Kind + '/' + v.Id + '/Assign', { from: x, to: y }) }); };
        // two requests of a series made one cannot be taken apart again: no "undo" then
        go(from, to).then(refresh).then(function () { toast(T('assigned', u.Name), both ? null : T('undo'), function () { go(to, from).then(refresh); }, true); }, function () { toast(T('failed')); refresh(); });
      });
      ((!phone() && f) || (tv() && b.querySelector('[aria-checked="true"]')) || b).focus({ preventScroll: true });
    }, function () { toast(T('failed')); });
  }

  /* ---------- a title's page ---------- */
  function out_(url, label) { return '<a class="bf-rq-x" href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'; }
  function row_(title, cards) { return '<section class="bf-rq-row"><h2>' + title + '</h2><div class="bf-rq-sw"><div class="emby-scroller" data-horizontal="true"><div class="scrollSlider">' + cards + '</div></div></div></section>'; }
  function oneHtml(d) {
    var v = d.Title, m = d.More, k = key(v), film = v.Kind === 'movie', a = d.Asked, on = '', len = m.Minutes ? (m.Minutes >= 60 ? Math.floor(m.Minutes / 60) + T('h') : '') + (m.Minutes % 60 || m.Minutes < 60 ? (m.Minutes >= 60 ? ('0' + m.Minutes % 60).slice(-2) : m.Minutes + T('min')) : '') : '';
    var big = function (act, icon, label, cls) { return '<button type="button" class="bf-rq-a ' + cls + '" data-a="' + act + '"' + (S.busy[k] ? ' aria-busy="true"' : '') + '>' + (S.busy[k] ? '<span class="bf-rq-w"><i></i></span>' : ic(I[icon], 2.2)) + label + '</button>'; };
    var said = function (icon, label, cls) { return '<span class="bf-rq-a said ' + (cls || '') + '">' + ic(I[icon], 2.2) + label + '</span>'; };
    if (v.State === 'have') on = v.Item ? '<a class="bf-rq-a go" href="' + href(v) + '">' + ic(I.check, 2.2) + T('open') + '</a>' : said('check', T('have'), 'ok');
    else if (film) on = a ? (a.Mine ? big('drop', 'x', T('drop'), '') : said('clock', T('asked')) + (a.Admin ? big('dropall', 'x', T('dropAll'), '') : '')) : big('add', 'plus', T('ask'), 'go');
    else on = a && a.Mine ? big('seasons', 'pen', T('edit'), 'go') + big('drop', 'x', T('drop'), '') : (v.State === 'can' ? big('seasons', 'plus', T('ask'), 'go') : said('clock', T('asked'))) + (a && a.Admin ? big('dropall', 'x', T('dropAll'), '') : '');
    if (v.State !== 'have' && v.Item) on += '<a class="bf-rq-a" href="#/details?id=' + v.Item + '&serverId=' + ApiClient.serverId() + '">' + ic(I.film, 1.8) + T('open') + '</a>';
    if (m.Trailer) on += '<a class="bf-rq-a" href="https://www.youtube.com/watch?v=' + encodeURIComponent(m.Trailer) + '" target="_blank" rel="noopener noreferrer">' + ic('<path d="M8 5.5v13l10.5-6.5z"/>', 1.8) + T('trailer') + '</a>';
    var facts = [[film ? 'director' : 'creator', m.Directors], ['writers', m.Writers], [film ? 'studio' : 'network', m.Studios], ['genres', m.Genres], ['original', d.Original && d.Original !== v.Name ? [d.Original] : []]].filter(function (f) { return f[1] && f[1].length; });
    return '<div class="bf-rq-dh"><h1>' + esc(v.Name) + '</h1><div class="bf-rq-mi">' + [v.Year ? '<span>' + v.Year + (m.Ended && m.Ended !== v.Year ? ' - ' + m.Ended : '') + '</span>' : '', len ? '<span>' + len + '</span>' : '', m.Rating ? '<span class="pg">' + esc(m.Rating) + '</span>' : '', m.Vote ? '<span class="st"><svg class="bf-ic" viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 2.8l2.8 6 6.5.8-4.8 4.5 1.3 6.5L12 17.4l-5.8 3.2 1.3-6.5L2.7 9.6l6.5-.8z"/></svg>' + String(m.Vote.toFixed(1)).replace('.', /^fr/i.test(lang()) ? ',' : '.') + '</span>' : '', v.Partly ? '<span class="ok">' + (v.Next ? T(v.NextSoon ? 'nextSoon' : 'nextS', v.Next) : T('partly')) + '</span>' : ''].join('') + '</div><div class="bf-rq-as">' + on + '</div>' +
      (a ? '<div class="bf-rq-by">' + a.People.map(function (p) { return '<div>' + face(p, since(p, film), a.Admin) + '<span><b>' + esc(named2(p)) + '</b><small>' + esc(since(p, film)) + '</small></span></div>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="bf-rq-dc"><div>' + (m.Tagline ? '<p class="tg">' + esc(m.Tagline) + '</p>' : '') + (m.Overview ? '<p class="ov">' + esc(m.Overview) + '</p>' : '') + '<div class="lk">' + (d.Imdb ? out_('https://www.imdb.com/title/' + encodeURIComponent(d.Imdb), 'IMDb') : '') + out_('https://www.themoviedb.org/' + (film ? 'movie' : 'tv') + '/' + v.Id, 'TMDB') + '</div></div>' +
      (facts.length ? '<dl>' + facts.map(function (f) { return '<div><dt>' + T(f[0]) + '</dt><dd>' + f[1].map(esc).join(', ') + '</dd></div>'; }).join('') + '</dl>' : '') + '</div>' +
      (d.Seasons && d.Seasons.length ? row_(T('seasonsH'), d.Seasons.map(function (s) {
        var st = s.State, line = st === 'have' ? T('here') : st === 'asked' ? T('asked') : st === 'soon' ? T('soon') : st === 'part' ? T('partOf', { a: s.Have, b: s.Episodes }) : s.Episodes === 1 ? T('ep') : T('eps', s.Episodes), nm = seasonName(s);
        return '<div class="bf-rq-sc ' + st + '"><div class="bf-rq-p">' + poster(s.Poster || v.Poster) + (st === 'have' ? mark('check', T('here'), 'ok') : st === 'asked' ? mark('clock', T('asked')) : '') + '</div><b title="' + esc(nm) + '">' + esc(nm) + '</b><small>' + esc(line) + '</small></div>';
      }).join('')) : '') +
      (m.Cast && m.Cast.length ? row_(T('cast'), m.Cast.map(function (c) {
        return '<div class="bf-rq-sc p"><div class="bf-rq-p"><span class="bf-rq-no">' + esc(c.Name.charAt(0)) + '</span>' + (c.Photo ? '<img alt="" loading="lazy" decoding="async" src="' + IMG + 'w342' + esc(c.Photo) + '">' : '') + '</div><b title="' + esc(c.Name) + '">' + esc(c.Name) + '</b><small title="' + esc(c.Role || '') + '">' + esc(c.Role || '') + '</small></div>';
      }).join('')) : '');
  }
  function paintOne() {
    var b = S.box.querySelector('.bf-rq-one'), o = S.one, h, d = o && o.d, bd = b.querySelector('.bf-rq-bd'), pic = d && (d.Title.Backdrop ? IMG + (phone() ? 'w780' : 'original') + d.Title.Backdrop : ''), kept = b.__k === S.cur;
    S.box.classList.remove('wait');
    h = d ? oneHtml(d) : o && o.bad ? '<div class="bf-rq-msg" role="alert"><p>' + T(o.bad) + '</p>' + (o.bad === 'down' ? '<button type="button" class="bf-rq-go" data-a="again">' + T('retry') + '</button>' : '') + '</div>' : '<div class="bf-rq-dh bone" role="status" aria-label="' + T('busy') + '"><h1></h1><p></p><p></p></div>';
    if (kept && b.__h === h) return;
    var a = D.activeElement, keep = a && b.contains(a) ? focusKey(a) : null, xs = kept ? [].map.call(b.querySelectorAll('.emby-scroller'), function (s) { return s.scrollLeft; }) : [];
    b.__h = h; b.__k = S.cur;
    b.innerHTML = '<div class="bf-rq-bd' + (d && !pic ? ' none' : '') + '" aria-hidden="true"></div>' + h;
    if (bd && kept && bd.__p === pic) b.replaceChild(bd, b.firstChild);   // the picture already there stays
    else if (pic) { b.firstChild.__p = pic; b.firstChild.style.setProperty('--p', 'url("' + pic.replace(/["\\\n]/g, '') + '")'); }
    b.classList.toggle('still', kept && !!keep);
    xs.forEach(function (x, i) { var s = b.querySelectorAll('.emby-scroller')[i]; if (s) s.scrollLeft = x; });
    if (keep || (tv() && d)) { var n = keep && [].filter.call(b.querySelectorAll('button,a'), function (x) { return focusKey(x) === keep; })[0] || b.querySelector('.bf-rq-as button, .bf-rq-as a'); if (n) n.focus({ preventScroll: true }); if (n && tv() && !keep) [0, 60, 200].forEach(function (t) { setTimeout(function () { if (D.activeElement === n) window.scrollTo(0, 0); }, t); }); }
  }

  /* ---------- the name of a face: at once, for the mouse, the keyboard and the finger. Not the browser's own label:
     Jellyfin Desktop does not show it ---------- */
  var TP = null;
  function tip(f) {
    if (TP) { TP.remove(); TP = null; }
    if (!f || !f.dataset.tip) return;
    TP = el('div', 'bf-rq-tip', '<b>' + esc(f.dataset.tip) + '</b>' + (f.dataset.sub ? '<small>' + esc(f.dataset.sub) + '</small>' : '') + (f.dataset.u && !tv() && !S.touch ? '<small>' + T('assignTip') + '</small>' : ''));
    TP.setAttribute('role', 'tooltip'); TP.__f = f;
    D.body.appendChild(TP);
    var r = f.getBoundingClientRect(), w = TP.offsetWidth, h = TP.offsetHeight, up = r.top - h - 10;
    TP.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; TP.style.top = (up < 8 ? r.bottom + 10 : up) + 'px';
  }
  function over(e) { var f = e.target.closest && e.target.closest('.bf-rq-f[data-tip]'); if (f ? !TP || TP.__f !== f : TP) tip(f); }

  /* ---------- the same work under another number of TMDB? ---------- */
  function like(v, list, x) {
    var b = win(T('likeH'), 'like'), side = function (cap, t, pic) { return '<div><small>' + cap + '</small><span class="bf-rq-p">' + pic + '</span><b>' + esc(t.Name) + '</b><small>' + [T(t.Kind === 'movie' ? 'movie' : 'serie'), t.Year].filter(Boolean).join(' · ') + '</small></div>'; };
    var pic = x.Item ? '<span class="bf-rq-no">' + ic(I.film, 1.4) + '</span><img alt="" src="' + esc(ApiClient.getUrl('Items/' + x.Item + '/Images/Primary', { maxWidth: 342 })) + '">' : poster(x.Poster);
    b.innerHTML = '<div class="bf-ts-h"><h2>' + T('likeH') + '</h2><button type="button" class="bf-ts-x" data-w="close" title="' + T('close') + '" aria-label="' + T('close') + '">' + ic(I.x) + '</button></div><div class="bf-rq-two">' + side(T('likeNew'), v, poster(v.Poster)) + side(T(x.Held ? 'likeHave' : 'likeAsked'), x, pic) + '</div>' +
      '<div class="bf-ts-f"><button type="button" class="bf-rq-gh" data-w="other">' + T('other') + '</button><button type="button" class="bf-rq-go" data-w="close">' + T('same') + '</button></div>';
    b.addEventListener('error', function (e) { if (e.target.nodeName === 'IMG') e.target.remove(); }, true);
    b.addEventListener('click', function (e) { var t = e.target.closest('[data-w]'); if (!t) return; shut(); if (t.dataset.w === 'other') ask(v, list, true); });
    (tv() ? b.querySelector('.bf-rq-go') : b).focus({ preventScroll: true });
  }

  /* ---------- in and out ---------- */
  function tick() {
    var on = here() && !!me();
    if (H.classList.contains('bf-rq-on') !== on) H.classList.toggle('bf-rq-on', on);
    if (!on) { leave(); tip(); if (S.host) { S.host.classList.remove('bf-rq-host'); S.host = null; } if (S.box) { S.cur = ''; S.box.remove(); S.box = null; shut(); if (TO.el) TO.el.remove(); } return; }
    var i = D.querySelector('.page:not(.hide) #searchTextInput'), pg = i && i.closest('.page');
    if (S.box && pg && pg.contains(S.box)) return turn();
    if (!pg) return;
    if (S.user !== me()) { S.user = me(); S.q = ''; S.found = S.list = null; S.phase = ''; S.kind = 'all'; S.look = S.sort = null; }
    if (S.host && S.host !== pg) S.host.classList.remove('bf-rq-host');
    S.host = pg; pg.classList.add('bf-rq-host');   // Jellyfin's own search field and rows give way (CSS)
    pg.appendChild(S.box || build());
    S.first = !phone() && !tv();   // a keyboard: ready to type
    S.cur = wanted();
    paint(); refresh();
  }
  // leaving the page: next time it opens on the list. A title of the library opened from here is no leaving: its
  // "back" finds the search again
  function reset() { S.q = ''; S.kind = 'all'; S.page = 1; S.found = null; S.phase = ''; S.y = 0; S.no++; clearTimeout(S.t); if (S.box) S.box.querySelector('input').value = ''; }
  function leave() {
    if (S.box) S.from = pageOf(location.hash);
    if (S.from && pageOf(location.hash) !== S.from) { S.from = ''; reset(); }
    else if (S.box && !/^#\/details/.test(location.hash)) { S.from = ''; reset(); }
  }
  function pageOf(h) { var m = /[?&]id=([^&]+)/.exec(h); return h.split('?')[0] + (m ? m[1] : ''); }
  // its entry in the bars: always the list
  window.__bfRqHome = function () { S.from = ''; reset(); if (S.box) { S.first = false; if (!S.cur) { paint(); loadList(); } window.scrollTo(0, 0); } };
  // from the list to a title's page and back, where one was
  function turn() {
    var k = wanted();
    if (k === S.cur) return;
    shut(); tip();
    if (!S.cur) S.y = window.pageYOffset;
    S.cur = k; S.one = null; paint();
    if (k) { S.first = false; window.scrollTo(0, 0); loadOne(); }
    else { var was = S.box.querySelector('.bf-rq-one').__k, c = [].filter.call(S.box.querySelectorAll('.bf-rq-c'), function (x) { return x.dataset.k === was; })[0]; if (tv() && c) c.querySelector('.bf-rq-l').focus({ preventScroll: true });
      S.box.querySelector('.bf-rq-one').textContent = ''; S.box.querySelector('.bf-rq-one').__k = ''; refresh(); window.scrollTo(0, S.y); requestAnimationFrame(function () { window.scrollTo(0, S.y); }); }
  }
  function boot() {
    if (!me()) return setTimeout(boot, 400);
    window.addEventListener('hashchange', tick);
    window.addEventListener('popstate', tick);
    D.addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('.bf-cap a, .bf-rail a, .bf-panel a, .bf-pnav a'); if (x && x.getAttribute('href') === REQ && !(e.detail && x.closest('.bf-pnav'))) window.__bfRqHome(); }, true);
    D.addEventListener('mouseover', over); D.addEventListener('focusin', over); D.addEventListener('scroll', function () { if (TP) tip(); }, { capture: true, passive: true });
    D.addEventListener('click', function (e) {   // links to other sites: the app opens the computer's browser
      var x = e.target.closest && e.target.closest('.bf-rq a[target="_blank"]'), n = window.NativeShell;
      if (x && n && n.openUrl) { e.preventDefault(); n.openUrl(x.href); }
    });
    new MutationObserver(function () { if (here() !== !!S.box || (S.box && !S.box.isConnected)) tick(); }).observe(H, { childList: true, subtree: true });
    D.addEventListener('visibilitychange', function () { if (!D.hidden && S.box) loadList(); });
    setInterval(function () { if (S.box && !D.hidden && !S.q.trim() && !S.cur) loadList(); }, 60000);   // what others ask for, what arrives
    tick();
  }
  boot();
})();
