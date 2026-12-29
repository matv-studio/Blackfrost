/* =====================================================================
   BLACKFROST - interface script (Jellyfin 12.4). Loaded by blackfrost-boot.js, which leaves the settings of
   the plugin page in window.__bfCfg. All styling lives in blackfrost.css.
   Nothing is written to the server except what the native buttons do (play, played, favourite are forwarded
   to the card's own buttons), the display language of this device (Blackfrost/MyDevice) and the mark of a note
   closed for good (the account's display preferences "blackfrost").
   ===================================================================== */
(function () {
  'use strict';
  if (window.__bfMain) return;
  window.__bfMain = true;

  var D = document, H = D.documentElement;
  var CFG = window.__bfCfg || {}, FEAT = CFG.featured === 'random' || CFG.featured === 'latest' ? CFG.featured : '';
  // order and visibility of a bar: the settings' list, then what it does not name yet (a new library), shown
  function barOrder(key, items) {
    var list = CFG[key] || [], out = [], left = items.slice(), own = (CFG.nav && CFG.nav[key]) || {};   // own: this user's choices, the order stays the server's
    list.forEach(function (o) { left = left.filter(function (it) { if (it.id !== o.id) return true; if (own[it.id] != null ? own[it.id] : o.on !== false) out.push(it); return false; }); });
    left.forEach(function (it) {   // a library goes after the last library shown, the rest at the end
      if (own[it.id] != null ? !own[it.id] : it.off) return;
      var at = out.length;
      if (it.id === 'req') at = out.reduce(function (n, o, i) { return o.id === 'search' ? i + (key === 'side' ? 1 : 0) : n; }, out.length);   // beside Search
      if (/^lib:/.test(it.id) && list.length) at = out.reduce(function (n, o, i) { return /^lib:/.test(o.id) ? i + 1 : n; }, Math.min(1, out.length));
      out.splice(at, 0, it);
    });
    return out;
  }

  /* ---------- the theme's own words follow the app's display language (Jellyfin writes it on <html lang>):
     French when the app is in French, English otherwise ---------- */
  var STR = {
    fr: {
      select: 'Sélectionner', logo: (CFG.name || 'Blackfrost') + ' · Accueil', mainNav: 'Navigation principale', home: 'Accueil', favs: 'Favoris',
      search: 'Recherche', req: 'Demander du contenu', reqS: 'Demander', dash: 'Tableau de bord', menu: 'Menu', quickMenu: 'Menu rapide', closeMenu: 'Fermer le menu', close: 'Fermer',
      libs: 'Bibliothèques', you: 'Vous', settings: 'Paramètres', signOut: 'Se déconnecter', server: 'Serveur',
      metaMgr: 'Gestionnaire de métadonnées', profile: 'Profil', play: 'Lecture', resume: 'Reprendre', details: 'Détails',
      markSeen: 'Marquer comme vu', fav: 'Favori', seen: 'Vu', discover: 'À découvrir', minLeft: '{n} min restantes',
      latest: 'Ajouts récents', sortYear: 'Date de sortie', sortYearShort: 'Date', sortAdded: 'Ajouts récents', sortAddedShort: 'Récents',
      desc: 'Ordre décroissant (inverser)', asc: 'Ordre croissant (inverser)', sort: 'Tri', reverse: 'Inverser l’ordre',
      noFavs: 'Aucun favori ici pour le moment.', shuffle: 'Lecture aléatoire', filters: 'Filtres', sortBy: 'Trier', view: 'Affichage',
      prevPage: 'Page précédente', nextPage: 'Page suivante', options: 'Options', nav: 'Navigation',
      continueW: 'Continuer de regarder', nextUp: 'À suivre', all: 'All', prev: 'Précédent', next: 'Suivant',
      theme: 'Thème', optBars: 'Barres de défilement', optBarsH: 'Sinon, des flèches à droite du titre de chaque rangée',
      optFlat: 'Effets réduits', optFlatH: 'Ni zoom, ni fondu, ni voile', tsOpen: 'Paramètres du thème', tsLook: 'Apparence', tsNav: 'Navigation', tsHome: 'Accueil', tsPlayer: 'Lecteur', tsNext: 'Épisode suivant après', tsNextH: 'Compté à partir de l’encart « épisode suivant », qui arrive au générique ou 30 à 40 s avant la fin', tsNextEnd: 'Attendre la fin de l’épisode',
      tsAccent: 'Couleur d’accent', tsCustom: 'Couleur personnalisée', tsLight: 'Luminosité', tsReach: 'Portée de l’accent', tsStd: 'Standard', tsWide: 'Étendue',
      tsStdH: 'Progression, sélection et bouton principal', tsWideH: 'Aussi les boutons secondaires, les badges, les survols, les icônes de menu et les barres de défilement',
      tsRadius: 'Arrondi des affiches', tsPlay: 'Bouton lecture', tsCorner: 'Angle', tsCenter: 'Centre', tsHero: 'Panneau d’accueil', tsBack: 'Bouton retour en haut',
      tsTop: 'Barre du haut', tsSide: 'Barre latérale', tsClock: 'Heure', tsReset: 'Réinitialiser', tsResetH: 'Efface les choix faits ici et reprend ceux du serveur', tsServer: 'Réglages du serveur',
      nwTitle: 'Nouveau : personnalise l’app', nwText: 'Profil › Paramètres du thème',
      back: 'Retour', rbSoon: 'Redémarrage du serveur', rbBack: 'Retour en ligne d’ici 5 à 10 min'
    },
    en: {
      select: 'Select', logo: (CFG.name || 'Blackfrost') + ' · Home', mainNav: 'Main navigation', home: 'Home', favs: 'Favorites',
      search: 'Search', req: 'Request content', reqS: 'Request', dash: 'Dashboard', menu: 'Menu', quickMenu: 'Quick menu', closeMenu: 'Close the menu', close: 'Close',
      libs: 'Libraries', you: 'You', settings: 'Settings', signOut: 'Sign out', server: 'Server',
      metaMgr: 'Metadata manager', profile: 'Profile', play: 'Play', resume: 'Resume', details: 'Details',
      markSeen: 'Mark as watched', fav: 'Favorite', seen: 'Watched', discover: 'Discover', minLeft: '{n} min left',
      latest: 'Recently added', sortYear: 'Release date', sortYearShort: 'Date', sortAdded: 'Date added', sortAddedShort: 'Added',
      desc: 'Descending (reverse)', asc: 'Ascending (reverse)', sort: 'Sort', reverse: 'Reverse the order',
      noFavs: 'No favorites here yet.', shuffle: 'Shuffle', filters: 'Filters', sortBy: 'Sort', view: 'View',
      prevPage: 'Previous page', nextPage: 'Next page', options: 'Options', nav: 'Navigation',
      continueW: 'Continue watching', nextUp: 'Next up', all: 'All', prev: 'Previous', next: 'Next',
      theme: 'Theme', optBars: 'Scroll bars', optBarsH: 'Otherwise, arrows at the right of each row’s title',
      optFlat: 'Reduced effects', optFlatH: 'No zoom, no fade, no veil', tsOpen: 'Theme settings', tsLook: 'Appearance', tsNav: 'Navigation', tsHome: 'Home', tsPlayer: 'Player', tsNext: 'Next episode after', tsNextH: 'Counted from the “next episode” box, which comes with the credits or 30 to 40 s before the end', tsNextEnd: 'Wait for the end of the episode',
      tsAccent: 'Accent colour', tsCustom: 'Custom colour', tsLight: 'Brightness', tsReach: 'Accent scope', tsStd: 'Standard', tsWide: 'Extended',
      tsStdH: 'Progress, selection and the main button', tsWideH: 'Also secondary buttons, labels, hovers, menu icons and scroll bars',
      tsRadius: 'Poster corners', tsPlay: 'Play button', tsCorner: 'Corner', tsCenter: 'Centre', tsHero: 'Home billboard', tsBack: 'Back button at the top',
      tsTop: 'Top bar', tsSide: 'Side bar', tsClock: 'Clock', tsReset: 'Reset', tsResetH: 'Clears the choices made here and takes the server’s again', tsServer: 'Server settings',
      nwTitle: 'New: make the app yours', nwText: 'Profile › Theme settings',
      back: 'Back', rbSoon: 'Server restarting', rbBack: 'Back online within 5 to 10 min'
    }
  };
  // Jellyfin keeps the display language on this device only (localStorage "<userId>-language", "language" when
  // signed out); empty = automatic = the device's language. Read there rather than on <html lang>, which still
  // holds the device's language while the theme is being built
  function displayLang() {
    var s = null;
    try {
      var u = window.ApiClient && ApiClient.getCurrentUserId && ApiClient.getCurrentUserId();
      s = localStorage.getItem(u ? u + '-language' : 'language');
    } catch (e) { s = null; }
    return s || D.documentElement.getAttribute('data-culture') || navigator.language || '';
  }
  function uiLang() { return /^fr\b/i.test(displayLang()) ? 'fr' : 'en'; }
  var bootLang = null;
  function T(k, n) {
    if (!bootLang) bootLang = uiLang();
    var v = STR[bootLang][k] || STR.en[k] || k;
    return n == null ? v : v.replace('{n}', n);
  }
  // the language changed in Jellyfin's display settings: Jellyfin rewrites <html lang>, the page reloads once
  // so every label already drawn follows (at startup the stored language does not change, so no reload)
  new MutationObserver(function () { if (bootLang && uiLang() !== bootLang) location.reload(); })
    .observe(H, { attributes: true, attributeFilter: ['lang'] });

  /* ---------- apps and old engines (performance): html.bf-app in a Jellyfin app (desktop, Android, iOS
     web views), html.bf-lite there and on engines older than Chromium 100: the CSS swaps the effects
     recomputed every frame (blur behind bars, drifting billboard, masks on scrolling rows) for flat ones ---------- */
  function bfLite() {
    var ua = navigator.userAgent || '', m = ua.match(/Chrom(?:e|ium)\/(\d+)/);
    var app = !!window.NativeShell || /QtWebEngine|Jellyfin ?(?:Media ?Player|Desktop)|; wv\)/i.test(ua);
    var lite = app || (!!m && +m[1] < 100);
    var R = document.documentElement;
    if (R.classList.contains('bf-app') !== app) R.classList.toggle('bf-app', app);
    if (R.classList.contains('bf-lite') !== lite) R.classList.toggle('bf-lite', lite);
  }
  bfLite();

  /* ---------- scroll bars and reduced effects ----------
     bars: scroll bars shown (off: ‹ › on the rows); calm: no zoom, fade or veil, desktop app only (was "flat", on by default:
     a new name, so that the value saved then does not turn it on) */
  // it says "JellyfinDesktop/2.1.0 (Winnt; x86_64) Chrome/130.0.0.0": in one word, and no QtWebEngine
  var DESK_APP = !!window.jmpInfo || /QtWebEngine|Jellyfin ?(?:Media ?Player|Desktop)/i.test(navigator.userAgent || '');
  function prefs() { return { bars: CFG.bars !== false, calm: CFG.calm === true }; }   // the server's, or this user's own (blackfrost-boot.js)
  function applyPrefs() {
    var p = prefs(), pc = !H.classList.contains('layout-tv') && !H.classList.contains('layout-mobile');
    [['bf-nobars', !p.bars && pc], ['bf-flat', p.calm && DESK_APP]].forEach(function (c) {
      if (H.classList.contains(c[0]) !== c[1]) H.classList.toggle(c[0], c[1]);
    });
  }
  applyPrefs();
  function applyLook() {
    [['bf-nohero', CFG.hero === false], ['bf-noback', CFG.back === false], ['bf-nologo', CFG.logo === 'none'], ['bf-playcorner', CFG.play !== 'center']].forEach(function (c) { H.classList.toggle(c[0], c[1]); });
  }
  applyLook();
  // a short glide, ours: the browser's own ("smooth") is off in Jellyfin Desktop, where a row jumped. A new target
  // while it moves goes on from where it is; the wheel or a drag stops it
  function glide(sc, to, vert) {
    var k = vert ? 'scrollTop' : 'scrollLeft', from = sc[k], t0 = 0, id = 0, max = vert ? sc.scrollHeight - innerHeight : sc.scrollWidth - sc.clientWidth;
    to = Math.max(0, Math.min(max, to));
    if (sc.bfStop) sc.bfStop();
    if (Math.abs(to - from) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) { sc[k] = to; return; }
    var ms = Math.min(460, 220 + Math.abs(to - from) * .16);
    sc.bfStop = function () { cancelAnimationFrame(id); window.removeEventListener('wheel', sc.bfStop); sc.bfStop = null; };
    window.addEventListener('wheel', sc.bfStop, { passive: true });
    id = requestAnimationFrame(function step(now) {
      if (!t0) t0 = now - 8;
      var p = Math.min(1, (now - t0) / ms);
      sc[k] = from + (to - from) * (1 - Math.pow(1 - p, 3));
      if (p < 1) id = requestAnimationFrame(step); else if (sc.bfStop) sc.bfStop();
    });
  }
  /* ---------- engines without :has (Jellyfin Media Player: Chromium 83 to 87; TVs before 2023): what the CSS reads there
     from a card's content, said with classes (bf-h-*) ---------- */
  (function () {
    var has = true, t = 0;
    try { D.querySelector(':has(a)'); } catch (e) { has = false; }
    try { D.querySelector(':focus-visible'); } catch (e) {
      H.classList.add('bf-nofv');
      D.addEventListener('keydown', function (k) { if (/^(Tab|Arrow|Enter$| $)/.test(k.key)) H.classList.add('bf-kbd'); }, true);
      ['mousedown', 'pointerdown', 'touchstart'].forEach(function (n) { D.addEventListener(n, function () { H.classList.remove('bf-kbd'); }, { capture: true, passive: true }); });
    }
    if (has) return;
    H.classList.add('bf-nohas');
    function set(e, c, on) { if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); }
    var FAV = '.ratingbutton-icon-withrating, svg[data-testid="FavoriteIcon"].MuiSvgIcon-colorError', SEEN = '.playstatebutton-icon-played, svg[data-testid="CheckIcon"].MuiSvgIcon-colorError';
    function marks() {
      t = 0;
      if (playing()) return;
      [].forEach.call(D.querySelectorAll('.card'), function (c) {
        var b = c.querySelector('.cardOverlayButton-br');
        set(c, 'bf-h-br', b); set(c, 'bf-h-fav', b && b.querySelector(FAV)); set(c, 'bf-h-seen', b && b.querySelector(SEEN)); set(c, 'bf-h-bar', c.querySelector('.itemProgressBar, .itemLinearProgress'));
        if (b) [].forEach.call(b.querySelectorAll('button'), function (x) { set(x, 'bf-h-on', x.querySelector(FAV + ', ' + SEEN + ', .MuiSvgIcon-colorError')); });
      });
      [].forEach.call(D.querySelectorAll('.bf-fv-card'), function (c) { set(c, 'bf-h-fav', c.querySelector('button[data-a="fav"].on')); set(c, 'bf-h-seen', c.querySelector('button[data-a="seen"].on')); });
      [].forEach.call(D.querySelectorAll('.MuiAvatar-root'), function (a) { set(a, 'bf-h-no', !a.querySelector('img')); if (a.parentElement.nodeName === 'BUTTON') set(a.parentElement, 'bf-h-av', true); });
    }
    function soon() { if (!t) t = setTimeout(marks, 60); }
    bfWatch(soon);
    // a button pressed changes its class, not the page's structure
    new MutationObserver(function (l) {
      for (var i = 0; i < l.length; i++) if (l[i].target.closest && l[i].target.closest('.cardOverlayButton-br, .bf-fv-br')) return soon();
    }).observe(H, { attributes: true, attributeFilter: ['class'], subtree: true });
    soon();
  })();

  /* ---------- Jellyfin Desktop: black squares. Qt (6.9, Windows) hands a picture of the page over without waiting for
     the graphics card to have finished drawing it, and a page at rest is not drawn again: the unfinished picture stays
     until something moves. So, after each change, the window is drawn a few more times; everything is ready by then.
     Qt always draws the whole window, whatever changed: a dot of 2 px is enough. (A layer as large as the window did
     it before: it made every picture heavier to draw, hence more of them unfinished) ---------- */
  (function () {
    if (!DESK_APP) return;
    var s = null, x = 0, last = 0, ts = [];
    function nudge(end) {
      if (!s) { s = D.createElement('div'); s.className = 'bf-heal'; s.setAttribute('aria-hidden', 'true'); }
      s.style.display = end ? 'none' : '';   // hidden, not taken out: that would wake every watcher of the page
      if (end) return;
      if (!s.isConnected) (D.body || H).appendChild(s);
      x ^= 1; s.style.transform = 'translateX(' + x + 'px)';
    }
    function heal(e) {
      if (e && s && e.target === s) return;   // never its own doing
      var now = Date.now(); if (now - last < (e && e.type === 'mousemove' ? 250 : 30) || playing()) return; last = now;   // a film redraws the window all the time
      ts.forEach(clearTimeout);
      ts = [34, 90, 170, 300, 520, 900, 1400].map(function (ms, i, l) { return setTimeout(nudge, ms, i === l.length - 1); });
    }
    // pictures laid as backgrounds (posters, billboard) say nothing when they arrive: the network does
    try { new PerformanceObserver(function (l) { if (l.getEntries().some(function (e) { return /^(img|css|link)$/.test(e.initiatorType); })) heal(); }).observe({ type: 'resource' }); } catch (x) {}
    ['scroll', 'wheel', 'load', 'mousemove', 'transitionend', 'animationend', 'mouseover', 'mousedown', 'mouseup', 'keydown', 'focusin'].forEach(function (n) { D.addEventListener(n, heal, { capture: true, passive: true }); });
    ['resize', 'hashchange', 'focus'].forEach(function (n) { window.addEventListener(n, heal); });
    new MutationObserver(function (l) { if (l.some(function (m) { return [].concat([].slice.call(m.addedNodes), [].slice.call(m.removedNodes)).some(function (n) { return n !== s; }); })) heal(); }).observe(H, { childList: true, subtree: true });
    heal();
  })();
  /* ---------- Jellyfin Desktop: the wheel. Qt moves the page by a whole notch at once (its smooth scrolling is off):
     the page jumped, and each jump was a single picture, the very one Qt can show unfinished. Here a notch is a
     short glide (0.12 s): the eye follows, and the next picture mends the one before. Touchpads (small steps) and reduced
     effects keep the browser's own scrolling ---------- */
  (function () {
    if (!DESK_APP) return;
    var g = null;
    function room(n, d) { return d > 0 ? n.scrollTop < n.scrollHeight - n.clientHeight - 1 : n.scrollTop > 0; }
    function target(n, d) {   // what the browser would have scrolled
      var root = D.scrollingElement || H;
      for (; n && n !== D.body && n !== H && n.nodeType === 1; n = n.parentElement) {
        if (n.scrollHeight <= n.clientHeight + 1) continue;
        var o = getComputedStyle(n);
        if (!/auto|scroll/.test(o.overflowY)) continue;
        if (room(n, d) || /contain|none/.test(o.overscrollBehaviorY)) return n;
      }
      return /hidden|clip/.test(getComputedStyle(H).overflowY + getComputedStyle(D.body).overflowY) ? null : root;
    }
    function stop() { if (g) cancelAnimationFrame(g.id); g = null; }
    function step(now) {
      if (!g) return;
      var n = g.n;
      if (!n.isConnected || Math.abs(n.scrollTop - g.at) > 2) return stop();   // moved by something else: it wins
      var dt = Math.min(50, Math.max(1, now - (g.t || now - 16))); g.t = now;
      g.y += (g.to - g.y) * (1 - Math.exp(-dt / 20));
      if (Math.abs(g.to - g.y) < .6) g.y = g.to;
      n.scrollTop = g.y; g.at = n.scrollTop;
      if (g.y === g.to) return stop();
      g.id = requestAnimationFrame(step);
    }
    window.addEventListener('wheel', function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.deltaMode === 0 && Math.abs(e.deltaY) < 40) return stop();
      if (H.classList.contains('bf-flat') || playing() || matchMedia('(prefers-reduced-motion: reduce)').matches) return stop();
      var d = e.deltaMode === 1 ? e.deltaY * 20 : e.deltaMode === 2 ? e.deltaY * innerHeight * .9 : e.deltaY, n = target(e.target, d);
      if (!n) return;
      e.preventDefault();
      if (g && (g.n !== n || (g.to - g.y) * d < 0)) stop();   // another place, or the other way: from here
      if (!g) g = { n: n, y: n.scrollTop, at: n.scrollTop, to: n.scrollTop, t: 0, id: requestAnimationFrame(step) };
      g.to = Math.max(0, Math.min(n.scrollHeight - n.clientHeight, g.to + d));
    }, { passive: false });
    ['mousedown', 'keydown', 'hashchange'].forEach(function (k) { window.addEventListener(k, stop, true); });
  })();
  // our ‹ › on the rows when the scroll bars are hidden (Jellyfin's never come: nativeRows in blackfrost-boot.js)
  function rowArrows() {
    if (!H.classList.contains('bf-nobars')) return;
    D.querySelectorAll('.emby-scroller').forEach(function (sc) {
      var box = sc.parentNode, sl = sc.querySelector('.scrollSlider');
      if (!sl || !box || sc.getAttribute('data-horizontal') === 'false') return;
      var b = sc.previousElementSibling;
      if (b && b.classList.contains('emby-scrollbuttons') && !b.classList.contains('bf-sbs')) return;
      if (!b || !b.classList.contains('bf-sbs')) {
        b = el('div', 'emby-scrollbuttons padded-right bf-sbs');
        b.innerHTML = ['left', 'right'].map(function (d) {
          return '<button type="button" class="emby-scrollbuttons-button paper-icon-button-light" data-direction="' + d + '" title="' + T(d === 'left' ? 'prev' : 'next') + '"><span class="material-icons chevron_' + d + '" aria-hidden="true"></span></button>';
        }).join('');
        b.addEventListener('click', function (e) {
          var t = e.target.closest('button'); if (!t) return;
          // one title per click: from the edge of a card to the edge of the next one. Quick clicks add up (they
          // count from where the last one is going, not from where the row is now)
          var fwd = t.getAttribute('data-direction') === 'right', now = Date.now(), max = sc.scrollWidth - sc.clientWidth;
          var from = now - (b.bfAt || 0) < 700 ? b.bfTo : sc.scrollLeft, cards = [].filter.call(sl.querySelectorAll('.card'), function (c) { return c.offsetWidth; });
          if (!cards.length) return;
          var x0 = cards[0].getBoundingClientRect().left, edges = cards.map(function (c) { return c.getBoundingClientRect().left - x0; });
          var next = fwd ? edges.filter(function (x) { return x > from + 2; })[0] : edges.filter(function (x) { return x < from - 2; }).pop();
          b.bfTo = Math.max(0, Math.min(max, next == null ? (fwd ? max : 0) : next)); b.bfAt = now;
          glide(sc, b.bfTo);
        });
        sc.addEventListener('scroll', function () { arrowState(sc, b); }, { passive: true });
        box.classList.add('emby-scroller-container');
        box.insertBefore(b, sc);
      }
      arrowState(sc, b);
    });
  }
  // every row's ‹ › (Jellyfin's and ours) on the line of its title, not of the small name above it
  function alignArrows() {
    if (H.classList.contains('layout-tv') || H.classList.contains('layout-mobile')) return;
    var todo = [];
    D.querySelectorAll('.emby-scrollbuttons').forEach(function (b) {
      var t = b.parentNode.querySelector('.sectionTitle'), bt = b.querySelector('button:not(.hide)');
      if (!t || !bt || !bt.offsetHeight || !t.offsetHeight) return;
      var r = t.getBoundingClientRect(), q = bt.getBoundingClientRect(), d = Math.round((r.top + r.height / 2) - (q.top + q.height / 2));
      if (d) todo.push([b, (parseFloat(b.style.marginTop) || 0) + d]);
    });
    todo.forEach(function (x) { x[0].style.marginTop = x[1] + 'px'; });
  }
  // scroll bars of the page and of the rows, drawn here: some engines (Jellyfin Desktop) show none.
  // Drag the thumb, click the track to go there; the wheel and the keys stay the browser's
  function bar(sc, vert) {
    var b = el('div', 'bf-bar' + (vert ? ' bf-vbar' : '')), t = D.createElement('i'), page = vert && sc === D.scrollingElement, grab = null, size = 0, room = 0;
    b.setAttribute('aria-hidden', 'true'); b.appendChild(t);
    function max() { return vert ? sc.scrollHeight - (page ? innerHeight : sc.clientHeight) : sc.scrollWidth - sc.clientWidth; }
    function to(v, smooth) { if (smooth) return glide(sc, v, vert); if (sc.bfStop) sc.bfStop(); sc[vert ? 'scrollTop' : 'scrollLeft'] = v; }
    function draw() {
      var m = max(), off = m <= 2;
      if (b.classList.contains('off') !== off) b.classList.toggle('off', off);
      if (off) return;
      var len = vert ? b.clientHeight : b.clientWidth, view = vert ? innerHeight : sc.clientWidth;
      if (!len) return;
      size = Math.max(48, Math.round(len * view / (view + m))); room = len - size;
      t.style[vert ? 'height' : 'width'] = size + 'px';
      t.style.transform = 'translate' + (vert ? 'Y' : 'X') + '(' + (room * Math.min(1, Math.max(0, (vert ? sc.scrollTop : sc.scrollLeft) / m))).toFixed(1) + 'px)';
    }
    b.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      e.preventDefault(); draw();
      var r = b.getBoundingClientRect(), p = vert ? e.clientY - r.top : e.clientX - r.left, at = room * (vert ? sc.scrollTop : sc.scrollLeft) / max();
      if (e.target === t) grab = p - at;
      else { to((p - size / 2) / room * max(), true); return; }
      b.setPointerCapture(e.pointerId); b.classList.add('drag');
    });
    b.addEventListener('pointermove', function (e) {
      if (grab === null) return;
      var r = b.getBoundingClientRect();
      to(((vert ? e.clientY - r.top : e.clientX - r.left) - grab) / room * max());
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { grab = null; b.classList.remove('drag'); }); });
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
    (page ? window : sc).addEventListener('scroll', draw, { passive: true });
    if (window.ResizeObserver) { var o = new ResizeObserver(draw); o.observe(page ? D.body : sc); if (!page && sc.firstElementChild) o.observe(sc.firstElementChild); o.observe(b); }
    b.bfDraw = draw;
    return b;
  }
  function bars() {
    if (!H.classList.contains('layout-desktop') || H.classList.contains('bf-nobars') || H.classList.contains('layout-tv')) return;
    var v = D.querySelector('body > .bf-vbar');
    if (!v) { v = bar(D.scrollingElement || H, true); D.body.appendChild(v); }
    v.bfDraw();
    D.querySelectorAll('.emby-scroller').forEach(function (sc) {
      if (sc.getAttribute('data-horizontal') === 'false' || !sc.querySelector('.scrollSlider')) return;
      var n = sc.nextElementSibling;
      if (!n || !n.classList.contains('bf-bar')) { n = bar(sc, false); sc.parentNode.insertBefore(n, sc.nextSibling); }
      n.bfDraw();
    });
  }
  // hold the button and drag: the row follows the pointer, then glides to a stop. Under 6 px it is a click.
  // Jellyfin's own drag went with its scroller (nativeRows, blackfrost-boot.js)
  (function () {
    var g = null, eat = 0, raf = 0;
    function still() { cancelAnimationFrame(raf); }
    D.addEventListener('mousedown', function (e) {
      if (e.button || e.isTrusted === false || H.classList.contains('bf-tv') || !H.classList.contains('layout-desktop')) return;
      var sc = e.target.closest && e.target.closest('.emby-scroller');
      if (!sc || sc.getAttribute('data-horizontal') === 'false' || e.target.closest('.cardOverlayButton, .bf-sel, .itemSelectionPanel, input') || sc.scrollWidth - sc.clientWidth <= 2) return;
      still(); if (sc.bfStop) sc.bfStop(); g = { sc: sc, x: e.clientX, left: sc.scrollLeft, on: false, v: 0, px: e.clientX, t: e.timeStamp, el: e.target };
    }, true);
    window.addEventListener('mousemove', function (e) {
      if (!g) return;
      if (!(e.buttons & 1)) { end(); return; }
      var d = e.clientX - g.x;
      if (!g.on) {
        if (Math.abs(d) < 6) return;
        g.on = true; H.classList.add('bf-drag');
        // Jellyfin's long press would select the card after 550 ms: tell it the button is up
        g.el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      }
      e.preventDefault();
      var dt = Math.max(1, e.timeStamp - g.t); g.v = .7 * (e.clientX - g.px) / dt + .3 * g.v; g.px = e.clientX; g.t = e.timeStamp;
      g.sc.scrollLeft = g.left - d;
    }, true);
    function end(e) {
      var o = g; g = null;
      if (!o || !o.on) return;
      H.classList.remove('bf-drag'); eat = Date.now();
      var v = e && e.timeStamp - o.t > 80 ? 0 : o.v, last = performance.now();   // held still before letting go: no glide
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      (function step(now) {
        var dt = Math.min(40, now - last); last = now;
        o.sc.scrollLeft -= v * dt; v *= Math.pow(.995, dt);
        if (Math.abs(v) > .03) raf = requestAnimationFrame(step);
      })(last);
    }
    window.addEventListener('mouseup', function (e) { if (e.isTrusted) end(e); }, true);
    window.addEventListener('blur', function () { end(); });
    window.addEventListener('wheel', still, { passive: true });
    // the click that ends a drag opens nothing
    window.addEventListener('click', function (e) { if (eat && Date.now() - eat < 120 && e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } eat = 0; }, true);
    D.addEventListener('dragstart', function (e) { if (g && e.target.closest && e.target.closest('.emby-scroller')) e.preventDefault(); }, true);
  })();
  function arrowState(sc, b) {
    var max = sc.scrollWidth - sc.clientWidth, x = Math.abs(sc.scrollLeft), bt = b.children;
    b.classList.toggle('hide', max <= 2);
    bt[0].disabled = x <= 2; bt[1].disabled = x >= max - 2;
  }
  window.addEventListener('resize', function () { setTimeout(function () { rowArrows(); alignArrows(); bars(); }, 200); });
  bfWatch(function () { applyPrefs(); rowArrows(); alignArrows(); bars(); });

  /* ---------- Home in one go. Jellyfin builds Home piece by piece: the bar, then each row as its data comes
     (Continue Watching and Next Up often last), and the billboard follows the rows. Shown as it comes, the page
     jumps under the reader (seen in the desktop app: rows pushed down while scrolling). On the first display of
     Home in this page, it stays invisible and still until nothing in it has changed for 350 ms with its rows in
     and its billboard ready, at most 3.5 s; then it fades in once. Back on Home, Jellyfin keeps the page built.
     The CSS hides Home the same way until this script runs, and shows it after 3 s if it never does ---------- */
  var HW = { on: false, done: false, t0: 0, last: 0, obs: null, timer: 0 };
  var HW_KEYS = { ArrowDown: 1, ArrowUp: 1, PageDown: 1, PageUp: 1, Home: 1, End: 1, ' ': 1 };
  function hwBlock(e) {
    if (!HW.on) return;
    if (e.type === 'keydown' && !HW_KEYS[e.key]) return;
    e.preventDefault();
  }
  function homeWaitStart() {
    if (HW.on || HW.done) return;
    HW.on = true; HW.t0 = HW.last = Date.now();
    // our own rule too: the theme CSS (Jellyfin's branding) can arrive after this script
    if (!D.getElementById('bf-hw-css')) {
      var st = D.createElement('style');
      st.id = 'bf-hw-css';
      st.textContent = 'html.bf-homewait #indexPage,html.bf-homewait .bf-hero,html.bf-homewait .bf-mhero{opacity:0!important;pointer-events:none!important}';
      (D.head || H).appendChild(st);
    }
    H.classList.add('bf-homewait');
    // anything added or removed in the page (rows, cards, the billboard) restarts the 350 ms
    HW.obs = new MutationObserver(function () { HW.last = Date.now(); });
    HW.obs.observe(D.documentElement, { childList: true, subtree: true });
    // no scrolling an invisible page (it would show up already scrolled); a scroll lock would remove the scroll bar
    // and narrow the page when it comes back
    window.addEventListener('wheel', hwBlock, { passive: false });
    window.addEventListener('touchmove', hwBlock, { passive: false });
    window.addEventListener('keydown', hwBlock, true);
    homeWaitTick();
  }
  function homeWaitTick() {
    if (!HW.on) return;
    var now = Date.now(), c = D.querySelector('#indexPage:not(.hide) .homeSectionsContainer'), hero = D.getElementById('bf-hero');
    // desktop (600 px and wider): the theme's own layout and billboard must be in place too
    var heroOk = CFG.hero === false || !H.classList.contains('layout-desktop') || innerWidth < 600 || (H.classList.contains('bf-js') && hero && hero.classList.contains('ready'));
    // left before it was shown (an app that reopens on the last page it showed passes by Home): the wait is
    // called off and waits for the real first display
    if (!route().home) homeWaitEnd(true);
    else if (now - HW.t0 > 3500 || (c && c.querySelector('.card') && heroOk && now - HW.last >= 350)) homeWaitEnd();
    else HW.timer = setTimeout(homeWaitTick, 100);
  }
  function homeWaitEnd(off) {
    HW.on = false; HW.done = !off;
    clearTimeout(HW.timer);
    if (HW.obs) HW.obs.disconnect();
    window.removeEventListener('wheel', hwBlock, { passive: false });
    window.removeEventListener('touchmove', hwBlock, { passive: false });
    window.removeEventListener('keydown', hwBlock, true);
    H.classList.remove('bf-homewait');
    if (off) return;
    H.classList.add('bf-homein');
    setTimeout(function () { H.classList.remove('bf-homein'); }, 400);
  }
  if (route().home) homeWaitStart();

  /* ---------- one DOM watch shared by the three theme scripts (performance): a single
     MutationObserver for the whole page, batched every 120 ms. During video playback only the jobs
     marked "always" run (the player's on-screen controls change every second) ---------- */
  function bfWatch(fn, opt) {
    var B = window.__bfBus;
    if (!B) {
      B = window.__bfBus = { jobs: [], now: [], t: 0 };
      var flush = function () {
        B.t = 0;
        var pl = /^#\/video/.test(location.hash);
        for (var i = 0; i < B.jobs.length; i++) {
          if (pl && !B.jobs[i].always) continue;
          try { B.jobs[i].fn(); } catch (e) { console.warn('[bf]', e); }
        }
      };
      new MutationObserver(function () {
        for (var i = 0; i < B.now.length; i++) { try { B.now[i](); } catch (e) {} }
        if (!B.t) B.t = setTimeout(flush, 120);
      }).observe(document.documentElement, { childList: true, subtree: true });
    }
    if (opt && opt.now) B.now.push(opt.now);
    B.jobs.push({ fn: fn, always: !!(opt && opt.always) });
  }
  // TV layout: run the desktop theme on it (same CSS + rail/capsule/billboard), with "bf-tv" for
  // remote-control tweaks. Jellyfin's own TV behaviour (focus navigation) is untouched.
  function tvAsDesktop() {
    if (H.classList.contains('layout-tv') && !H.classList.contains('layout-desktop')) H.classList.add('layout-desktop', 'bf-tv');
    else if (!H.classList.contains('layout-tv') && H.classList.contains('bf-tv')) {
      // left the TV layout: drop our marker; keep layout-desktop if that is the layout Jellyfin switched to
      H.classList.remove('bf-tv');
      if (H.classList.contains('layout-mobile')) H.classList.remove('layout-desktop');
    }
  }
  tvAsDesktop();
  // switching layout (Settings → Display, or the desktop app's TV mode) without a reload: the theme was built
  // for the layout of the start, so start again on the new one (once settled, at most once every 10 s)
  function baseLayout() { return H.classList.contains('bf-narrow') ? 'desktop' : H.classList.contains('layout-tv') ? 'tv' : H.classList.contains('layout-mobile') ? 'mobile' : H.classList.contains('layout-desktop') ? 'desktop' : ''; }
  var BASE = '', baseT = 0;
  setTimeout(function () { BASE = baseLayout(); }, 4000);
  new MutationObserver(function () {
    tvAsDesktop();
    narrowAlias();
    if (!BASE) return;
    clearTimeout(baseT);
    baseT = setTimeout(function () {
      var now = baseLayout(), last = 0;
      if (!now || now === BASE || playing()) return;
      try { last = +sessionStorage.getItem('bf-relayout') || 0; } catch (x) {}
      if (Date.now() - last < 10000) { BASE = now; return; }
      try { sessionStorage.setItem('bf-relayout', Date.now()); } catch (x) {}
      location.reload();
    }, 400);
  }).observe(H, { attributes: true, attributeFilter: ['class'] });
  var S = { user: null, views: [], rail: [], anchor: 0, active: -1, heroCard: null, heroId: null, heroTimer: 0, heroReq: 0, heroAuto: true, detailReq: 0, tick: 0 };
  /* ---------- no theme CSS: Jellyfin drops the branding CSS on the dashboard and the metadata editor,
     where our nodes would render unstyled (1 400 px icons, a 40 000 px page). A style of our own hides
     them while --bf-k (declared by the theme) is missing ---------- */
  var GUARD = '.bf-rail,.bf-cap,.bf-back,.bf-panel,.bf-scrim,.bf-hero,.bf-logo,.bf-clock,.bf-libs,.bf-pg,.bf-mhero,.bf-fvbox,.bf-p1x,.bf-ptitle,#bf-sortbar,.bf-pnav';
  // a library tab made of rows (Genres…) rather than a grid: no A-Z picker (it cannot jump inside rows)
  function libRows() { H.classList.toggle('bf-librows', !!D.querySelector('.libraryPage:not(.hide) > .emby-scroller-container, .libraryPage:not(.hide) > .verticalSection')); }
  function cssGuard() {
    if (!D.getElementById('bf-guard')) {
      var g = D.createElement('style');
      g.id = 'bf-guard';
      g.textContent = GUARD.split(',').map(function (s) { return 'html.bf-nocss ' + s; }).join(',') + '{display:none!important}';
      D.head.appendChild(g);
    }
    H.classList.toggle('bf-nocss', !getComputedStyle(H).getPropertyValue('--bf-k').trim());
  }
  function guardSoon() { cssGuard(); setTimeout(cssGuard, 400); setTimeout(cssGuard, 1500); }
  window.addEventListener('hashchange', guardSoon);
  /* ---------- content-visibility (CSS, performance): the posters of a grid that are off screen are not
     drawn; until drawn once they keep the height of the first poster, so the page length stays right ---------- */
  function cvSize() {
    D.querySelectorAll('.page:not(.hide) .itemsContainer.vertical-wrap:not([data-bf-cih])').forEach(function (c) {
      var k = c.querySelector(':scope > .card'), h = k && k.offsetHeight;
      if (!h) return;
      c.style.setProperty('--bf-cih', h + 'px');
      c.setAttribute('data-bf-cih', '');
    });
  }
  /* ---------- selecting several titles ----------
     Jellyfin starts its multi-select on a 550 ms press on a card, with ANY mouse button. The thumb buttons
     (back / forward, 3 and 4) press on a card, the page changes before they are released, the release never
     reaches the old list and the timer fires: a card of the page you left gets selected ("0 sélectionné").
     Only the main button may start it. And on the desktop Jellyfin's empty selection box, at the top left of
     each Continue Watching / Next Up card (on hover), starts it at once on that card; once selecting, Jellyfin's own box takes over. */
  D.addEventListener('mousedown', function (e) {
    if (e.button !== 0 && e.target && e.target.closest && e.target.closest('.itemsContainer .card')) e.stopPropagation();
  }, true);
  function selStart(card) {
    // the same path as Jellyfin's long press, without the wait: its 550 ms timer runs at once
    var t = card.querySelector('.cardImageContainer, .cardScalable') || card, b = t.getBoundingClientRect(), st = window.setTimeout;
    window.setTimeout = function (fn, ms) { return st.call(window, fn, ms === 550 ? 0 : ms); };
    try { t.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, clientX: b.left + 8, clientY: b.top + 8 })); }
    finally { window.setTimeout = st; }
  }
  D.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('.bf-sel');
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    var card = btn.closest('.card');
    if (!card) return;
    var chk = card.querySelector('.itemSelectionPanel .chkItemSelect');
    if (chk) chk.click(); else selStart(card);
  }, true);
  function selTicks() {
    H.classList.toggle('bf-selecting', !!D.querySelector('.itemSelectionPanel'));
    D.querySelectorAll('.cardOverlayContainer:not([data-bf-sel])').forEach(function (o) {
      o.setAttribute('data-bf-sel', '');
      var card = o.closest('.card'), list = card && card.closest('.itemsContainer'), box = card && card.querySelector('.cardScalable');
      if (!box || !list || list.getAttribute('data-multiselect') === 'false' || card.classList.contains('personCard')) return;
      if (box.querySelector(':scope > .bf-sel')) return;
      // Jellyfin's own empty selection box (the markup emby-checkbox draws for multiSelectCheckboxOutline), in the
      // picture's frame: it grows with it, as the other buttons. The input is never shown nor ticked. The CSS shows it
      // on the Continue Watching / Next Up rows only
      var b = el('span', 'bf-sel', '<input type="checkbox" class="emby-checkbox" tabindex="-1" aria-hidden="true"><span></span>' +
        '<span class="checkboxOutline multiSelectCheckboxOutline"><span class="material-icons checkboxIcon checkboxIcon-checked check" aria-hidden="true"></span>' +
        '<span class="material-icons checkboxIcon checkboxIcon-unchecked" aria-hidden="true"></span></span>');
      b.setAttribute('role', 'button'); b.title = T('select'); b.setAttribute('aria-label', T('select'));
      box.appendChild(b);
    });
  }
  /* ---------- home rows by what they are, not by their position: every account (and the TV layout, which
     adds a row) orders Settings → Home differently, and a fresh app shows the default order with "My Media"
     first. Each row gets data-bf-sec = tiles | resume | nextup | latest | other | empty; "My Media" is hidden
     (the rail / "⋯" list the libraries). The rows are NEVER moved in the page: Jellyfin's item lists stop
     loading once detached (emby-itemscontainer detachedCallback drops fetchData), so the order shown is set
     with CSS order (desktop). The row under the billboard gets data-bf-top = row (Continue Watching, else
     Next Up) or bill (neither: Recently Added carries a random billboard); each row's class is watched, so
     Jellyfin hiding an empty row moves the billboard at once ---------- */
  function secKind(s) {
    if (s.querySelector('.homeLibraryButtonContainer')) return 'tiles';
    var ic = s.querySelector('.itemsContainer'), mon = ic && ic.getAttribute('data-monitor');
    if (mon === 'videoplayback,markplayed') return s.querySelector('.sectionTitleContainer') ? 'nextup' : 'resume';
    if (mon) return 'other';                                     // music / books to resume
    if (!s.classList.contains('verticalSection') && s.querySelector(':scope > .verticalSection')) return 'latest';
    if (ic && ic.querySelector('.card[data-isfolder="true"]') && !ic.querySelector('.card[data-isfolder="false"]') && s.querySelector(':scope > .sectionTitle')) return 'tiles';
    return s.firstElementChild ? 'other' : 'empty';
  }
  var secObs = null, secRaf = 0;
  function homeTop(c) {
    var top = null, mode = '';
    ['resume', 'nextup'].some(function (k) { var x = c.querySelector(':scope > [data-bf-sec="' + k + '"]:not(.hide)'); if (x) { top = x; mode = 'row'; } return !!x; });
    if (!top) { top = c.querySelector(':scope > [data-bf-sec="latest"]'); mode = top ? 'bill' : ''; }
    // this Home had something to resume a moment ago: its row is on its way (it often comes after the others). The
    // others wait for it, out of sight, 1.5 s at most, rather than take its place and be pushed down
    if (!c.__bfT) { c.__bfT = Date.now(); setTimeout(function () { homeTop(c); }, 1520); }
    var wait = mode === 'bill' && S.homeRow && Date.now() - c.__bfT < 1500;
    if (c.classList.contains('bf-wait') !== !!wait) c.classList.toggle('bf-wait', !!wait);
    if (mode && !wait) S.homeRow = mode === 'row';
    [].forEach.call(c.children, function (x) {
      var m = x === top ? mode : null;
      if (x.getAttribute('data-bf-top') !== m) { if (m) x.setAttribute('data-bf-top', m); else x.removeAttribute('data-bf-top'); }
    });
  }
  function tagHome() {
    var c = D.querySelector('#indexPage:not(.hide) .homeSectionsContainer');
    if (!c) return;
    if (!secObs) secObs = new MutationObserver(function () {
      if (secRaf) return;
      secRaf = requestAnimationFrame(function () { secRaf = 0; var cc = D.querySelector('#indexPage:not(.hide) .homeSectionsContainer'); if (cc) homeTop(cc); });
    });
    [].forEach.call(c.children, function (x) {
      var k = secKind(x);
      if (x.getAttribute('data-bf-sec') !== k) x.setAttribute('data-bf-sec', k);
      if (!x.__bfObs) { x.__bfObs = true; secObs.observe(x, { attributes: true, attributeFilter: ['class'] }); }
    });
    homeTop(c);
  }
  var HERO_CARDS = '#homeTab .homeSectionsContainer > [data-bf-sec="resume"] .card[data-id], #homeTab .homeSectionsContainer > [data-bf-sec="nextup"] .card[data-id]';

  /* ---------- icons (mockup set, 24×24 stroke) ---------- */
  var P = {
    back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
    menu: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
    film: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M7.5 5v14M16.5 5v14M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="3"/><path d="M8 20h8M12 17v3"/>',
    animeFilm: '<rect x="3.5" y="4.5" width="17" height="15" rx="3.5"/><path d="M12 8l1.1 2.6 2.6 1.1-2.6 1.1L12 15.4l-1.1-2.6-2.6-1.1 2.6-1.1z"/>',
    animeTv: '<rect x="3" y="5" width="18" height="12" rx="3"/><path d="M8 20h8M12 7.8l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z"/>',
    music: '<circle cx="8" cy="17" r="2.5"/><circle cx="17" cy="15" r="2.5"/><path d="M10.5 17V6l9-2v11"/>',
    folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/>',
    req: '<path d="M20 11V7.5A2.5 2.5 0 0 0 17.5 5h-11A2.5 2.5 0 0 0 4 7.5v9A2.5 2.5 0 0 0 6.5 19H11"/><path d="M8.3 5v14M4 9.7h4.3M4 14.3h4.3M15.7 5v5.5"/><path d="M17.8 14v7M14.3 17.5h7"/>',
    heart: '<path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z"/>',
    groups: '<circle cx="8.5" cy="9" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M3 19c.4-3 2.7-5 5.5-5s5.1 2 5.5 5M14.5 14.3c.6-.2 1.3-.3 2-.3 2.4 0 4.2 1.6 4.5 4.5"/>',
    box: '<rect x="4" y="8.5" width="16" height="11" rx="2.5"/><path d="M6.5 5.5h11M9 3h6"/>',
    dash: '<rect x="4" y="4" width="7" height="9" rx="2"/><rect x="13" y="4" width="7" height="5" rx="2"/><rect x="13" y="11" width="7" height="9" rx="2"/><rect x="4" y="15" width="7" height="5" rx="2"/>',
    meta: '<path d="M4 12.5V5a1 1 0 0 1 1-1h7.5L20 11.5 12.5 19z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    shuffle: '<path d="M4 7h3.5c2.2 0 3.6 1.2 4.8 3.2l1.4 2.6c1.2 2 2.6 3.2 4.8 3.2H20M4 17h3.5c1.5 0 2.6-.6 3.5-1.6M14.5 8.6c.9-1 2-1.6 3.5-1.6H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>',
    play: '<path class="f" d="M7.5 4.8v14.4a.8.8 0 0 0 1.2.7l11.6-7.2a.8.8 0 0 0 0-1.4L8.7 4.1a.8.8 0 0 0-1.2.7z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    selbox: '<rect x="4.5" y="4.5" width="15" height="15" rx="4"/><path d="m8.6 12.2 2.3 2.3 4.5-4.8"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    az: '<path d="M4 17 7.5 7 11 17M5.2 13.5h4.6M13.5 7H20l-6.5 10H20"/>',
    grid: '<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>',
    prev: '<path d="M14.5 6 8.5 12l6 6"/>',
    next: '<path d="m9.5 6 6 6-6 6"/>'
  };
  function ic(n, cls) { return '<svg class="bf-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>'; }
  // desktop layout in a window narrower than 600 px (desktop app made small): the desktop theme cannot fit,
  // the phone theme can. <html> gets layout-mobile + bf-narrow (Jellyfin itself keeps running as desktop)
  function narrowAlias() {
    if (H.classList.contains('layout-tv') || H.classList.contains('bf-tv')) return;
    var n = H.classList.contains('bf-narrow');
    if (innerWidth < 600 && (n || H.classList.contains('layout-desktop'))) {
      if (H.classList.contains('layout-desktop')) H.classList.remove('layout-desktop');
      if (!n) H.classList.add('layout-mobile', 'bf-narrow');
      if (window.ApiClient && ApiClient.getCurrentUserId && ApiClient.getCurrentUserId()) mobileStart(ApiClient);
    } else if (n && innerWidth >= 600) {
      H.classList.remove('layout-mobile', 'bf-narrow'); H.classList.add('layout-desktop');
      if (!D.getElementById('bf-rail')) location.reload();   // the desktop theme was never built in this window
    }
  }
  var narrowT = 0;
  window.addEventListener('resize', function () { clearTimeout(narrowT); narrowT = setTimeout(narrowAlias, 150); });
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- routes ---------- */
  function libHref(v) {
    var t = v.CollectionType;
    if (t === 'movies') return '#/movies?topParentId=' + v.Id + '&collectionType=movies';
    if (t === 'tvshows') return '#/tv?topParentId=' + v.Id + '&collectionType=tvshows';
    if (t === 'music') return '#/music?topParentId=' + v.Id + '&collectionType=music';
    // the TV layout has no #/boxsets route ("Page introuvable"): there, the plain list of the folder
    if (t === 'boxsets') return H.classList.contains('layout-tv') ? '#/list?parentId=' + v.Id + '&serverId=' + (v.ServerId || ApiClient.serverId()) : '#/boxsets?topParentId=' + v.Id + '&collectionType=boxsets';
    return '#/list?parentId=' + v.Id;
  }
  function libIcon(v) {
    var anime = /anim/i.test(v.Name), t = v.CollectionType;
    if (t === 'movies') return anime ? 'animeFilm' : 'film';
    if (t === 'tvshows') return anime ? 'animeTv' : 'tv';
    if (t === 'music') return 'music';
    if (t === 'boxsets') return 'box';
    return 'folder';
  }
  function route() {
    var h = location.hash || '#/';
    var m = h.match(/[?&](?:topParentId|parentId)=([0-9a-f]{32})/i);
    return {
      hash: h,
      home: /^#\/(home)?(\?(?!.*tab=1).*)?$/.test(h) || h === '#/' || h === '',
      fav: /^#\/home\?.*tab=1/.test(h),
      lib: m ? m[1] : null,
      req: /^#\/search\?(?:.*&)?bf=request/.test(h),
      search: /^#\/search/.test(h) && !/[?&]bf=/.test(h),
      dash: /^#\/(dashboard|metadata)/.test(h),
      settings: /^#\/(mypreferencesmenu|userprofile|mypreferences)/.test(h),
      chrome: !/^#\/(login|selectserver|startup|video|wizard)/.test(h)
    };
  }

  /* ---------- where « back » goes: one step back in Jellyfin's own router, never out of Blackfrost (a browser's back
     from the first page would leave the site). Jellyfin's router numbers its history entries (history.state.idx);
     without that number, the pages seen here: the page before the current one again is a back move ---------- */
  // a page is its path and the item or library it shows: Jellyfin rewrites the address of the same page (adds
  // serverId…), which is no move
  function pageKey(h) {
    var m = /[?&](id|topParentId|parentId|bf)=([^&]+)/.exec(h);
    var t = /[?&]bf=.*[?&]t=([^&]+)/.exec(h);   // a title of "Request content"
    return h.split('?')[0] + '|' + (m ? m[2] : '') + (t ? '|' + t[1] : '');
  }
  var HIST = [pageKey(location.hash)];
  function noteRoute() {
    var k = pageKey(location.hash);
    if (HIST[HIST.length - 1] === k) return;
    if (HIST.length > 1 && HIST[HIST.length - 2] === k) HIST.pop();
    else { HIST.push(k); if (HIST.length > 100) HIST.shift(); }
  }
  function goBack() {
    var R = window.Emby && Emby.Page, st = history.state, idx = st && typeof st.idx === 'number' ? st.idx : null;
    if (history.length > 1 && (idx != null ? idx > 0 : HIST.length > 1)) { if (R && R.back) R.back(); else history.back(); }
    else location.hash = '#/home';
  }

  var REQ = '#/search?bf=request';   // the page "Request content" (blackfrost-requests.js)

  /* ---------- brand + capsule ---------- */
  function buildTop() {
    var logo = el('a', 'bf-logo');
    logo.id = 'bf-logo'; logo.href = '#/home'; logo.setAttribute('aria-label', T('logo'));
    D.body.appendChild(logo);

    var cap = el('nav', 'bf-cap');
    cap.id = 'bf-cap'; cap.setAttribute('aria-label', T('mainNav'));
    var tabs = [{ id: 'home', href: '#/home', label: T('home'), icon: 'home', k: 'home' }, { id: 'fav', href: '#/home?tab=1', label: T('favs'), icon: 'heart', k: 'fav' }];
    S.views.forEach(function (v) {   // libraries: off unless the settings show them, except Collections
      tabs.push({ id: 'lib:' + v.Id, href: libHref(v), label: v.Name, icon: libIcon(v), k: 'box', lib: v.Id, off: v.CollectionType !== 'boxsets' });
    });
    if (CFG.req) tabs.push({ id: 'req', href: REQ, label: T('req'), icon: 'req', k: 'req', only: 1 });
    tabs.push({ id: 'search', href: '#/search', label: T('search'), icon: 'search', k: 'search', only: 1 });   // icon only
    var shown = barOrder('top', tabs), many = shown.filter(function (t) { return t.id !== 'req'; }).length > 4;   // more than four: Home and Favorites keep their icon only
    shown.forEach(function (t) {
      if (many && (t.id === 'home' || t.id === 'fav')) t.only = 1;
      var a = el('a', t.only ? 'bf-tab bf-tab-ic' : 'bf-tab', ic(t.icon) + (t.only ? '' : '<span>' + esc(t.label) + '</span>'));
      if (t.only) { a.setAttribute('aria-label', t.label); a.title = t.label; }
      a.href = t.href; a.setAttribute('data-k', t.k); if (t.lib) a.setAttribute('data-lib', t.lib);
      cap.appendChild(a);
    });
    D.body.appendChild(cap);

    // back: the only one on desktop pages (Jellyfin's arrow is removed, and the desktop app has no browser
    // buttons). Same glass and height as the capsule, on the titles' left edge; the CSS keeps it off Home
    // (nothing before) and the player (it has its own)
    var back = el('button', 'bf-back', ic('back'));
    back.type = 'button'; back.id = 'bf-back'; back.setAttribute('aria-label', T('back')); back.title = T('back');
    back.addEventListener('click', goBack);
    D.body.appendChild(back);

    // favicon from the CSS logo
    var u = getComputedStyle(H).getPropertyValue('--bf-logo').trim().match(/url\(["']?(.*?)["']?\)$/);
    if (u) {
      var l = D.querySelector('link[rel~="icon"]') || D.head.appendChild(el('link'));
      l.rel = 'icon'; l.href = u[1];
    }
  }

  /* ---------- TV remote and the billboard: it lives outside Jellyfin's pages, so their arrow-key
     navigation never reaches its buttons. Up from the first row goes to them, Down comes back ---------- */
  function tvHeroKeys(e) {
    if (!H.classList.contains('bf-tv') || !/^Arrow/.test(e.key)) return;
    var a = D.activeElement, tabs = [].slice.call(D.querySelectorAll('.bf-cap .bf-tab')), j = tabs.indexOf(a);
    // our capsule (Accueil · Favoris · Collections · loupe): Left/Right inside it, Down back to the billboard
    if (j >= 0) {
      if (e.key === 'ArrowLeft' && j > 0) tabs[j - 1].focus();
      else if (e.key === 'ArrowRight' && j < tabs.length - 1) tabs[j + 1].focus();
      else if (e.key === 'ArrowDown' && H.classList.contains('bf-home') && D.querySelector('#bf-hero.ready .bf-bt')) D.querySelector('#bf-hero .bf-bt').focus({ preventScroll: true });
      else return;
      e.preventDefault(); e.stopPropagation();
      return;
    }
    if (!H.classList.contains('bf-home')) return;
    var bts = [].slice.call(D.querySelectorAll('#bf-hero .bf-acts .bf-bt')), i = bts.indexOf(a);
    var first = D.querySelector('#indexPage:not(.hide) .homeSectionsContainer .card');
    var row = first && first.closest('.verticalSection');
    // the TV layout centres whatever gets the focus: the billboard is at the very top, keep the page there
    var go = function (b) { b.focus({ preventScroll: true }); window.scrollTo(0, 0); setTimeout(function () { window.scrollTo(0, 0); }, 60); };
    if (i >= 0) {
      if (e.key === 'ArrowLeft' && i > 0) go(bts[i - 1]);
      else if (e.key === 'ArrowRight' && i < bts.length - 1) go(bts[i + 1]);
      else if (e.key === 'ArrowDown' && first) first.focus();
      else if (e.key === 'ArrowLeft') { var sl = D.querySelector('.bf-rail .bf-slot.on') || D.querySelector('.bf-rail .bf-slot'); if (sl) sl.focus(); }
      else if (e.key === 'ArrowUp' && tabs.length) (D.querySelector('.bf-cap .bf-tab.on') || tabs[0]).focus();   // up to the capsule
      else return;
      e.preventDefault(); e.stopPropagation();
      return;
    }
    if (e.key === 'ArrowUp' && row && row.contains(a) && bts.length && D.getElementById('bf-hero').classList.contains('ready')) {
      e.preventDefault(); e.stopPropagation();
      go(bts[0]);
    }
  }
  window.addEventListener('keydown', tvHeroKeys, true);
  // TV, arrival at Home: Jellyfin focuses the first card and the layout scrolls the billboard away.
  // Until the remote is first used, the focus goes to the billboard's main button instead (only when
  // the focus is nowhere or on a card: a capsule tab or a rail slot chosen by the user is left alone)
  window.addEventListener('keydown', function () { S.keyed = true; }, true);
  function tvFirstFocus() {
    if (!H.classList.contains('bf-tv') || S.keyed) return;
    [0, 600, 1500, 3000].forEach(function (t) {
      setTimeout(function () {
        if (S.keyed || !H.classList.contains('bf-home')) return;
        var a = D.activeElement, b = D.querySelector('#bf-hero.ready .bf-acts .bf-pri');
        if (!b || a === b || (a && a !== D.body && !(a.closest && a.closest('.card')))) return;
        b.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }, t);
    });
  }

  /* ---------- TV remote: the rail, the capsule and Jellyfin's header buttons are outside Jellyfin's pages.
     Our own moves for the rail; for the rest, when an arrow key did not move the focus at all, we move it:
     Left → rail, Up → top bar, Right/Down from the top bar or the rail → back to the page ---------- */
  function tvVis(el) {
    if (!el || el.disabled || !D.body.contains(el)) return false;   // disabled (greyed quick sorts): not a stop
    var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  }
  function tvFirst(list) { for (var i = 0; i < list.length; i++) if (tvVis(list[i])) return list[i]; return null; }
  function tvGo(el) { if (el) { el.focus({ preventScroll: !!(el.closest && el.closest('.bf-rail, .bf-cap, .skinHeader')) }); return true; } return false; }
  function tvTop() {   // top bar, left to right: capsule (or the library tabs + quick sorts), then Jellyfin's header buttons
    var cap = [].slice.call(D.querySelectorAll('.bf-cap .bf-tab')).filter(tvVis);
    var tabs = [].slice.call(D.querySelectorAll('.skinHeader .headerTabs .emby-tab-button, .skinHeader .headerTabs #bf-sortbar > button')).filter(tvVis);
    var right = [].slice.call(D.querySelectorAll('.skinHeader .headerRight button, .skinHeader .headerLeft button')).filter(tvVis);
    right.sort(function (x, y) { return x.getBoundingClientRect().left - y.getBoundingClientRect().left; });
    var left = right.filter(function (x) { return x.getBoundingClientRect().left < innerWidth / 2; });
    right = right.filter(function (x) { return left.indexOf(x) < 0; });
    return left.concat(cap.length ? cap : tabs, right);
  }
  function tvPage() {   // back into the page: where the focus last was, else the billboard / first card / first control
    if (tvVis(S.tvLast)) return S.tvLast;
    if (H.classList.contains('bf-home')) { var hb = D.querySelector('#bf-hero.ready .bf-bt'); if (tvVis(hb)) return hb; }
    return tvTopLeft(D.querySelectorAll('.page:not(.hide) .card, .page:not(.hide) .bf-fv-link, .page:not(.hide) .listItem')) ||
      tvFirst(D.querySelectorAll('.page:not(.hide) .card, .page:not(.hide) .itemsContainer button, .page:not(.hide) button:not([disabled]), .page:not(.hide) a[href], .bf-fvbox .bf-fv-link'));
  }
  function tvRailSlots() { return [].slice.call(D.querySelectorAll('.bf-rail .bf-slot')); }
  // the top-left visible control of the page (DOM order put the focus on a poster in the middle of the grid)
  function tvTopLeft(list) {
    var best = null, bx = 0, by = 0;
    [].forEach.call(list, function (e) {
      if (!tvVis(e) || (e.closest && e.closest('.bf-rail, .bf-cap, .skinHeader, .bf-panel'))) return;
      var r = e.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      if (!best || r.top < by - 8 || (Math.abs(r.top - by) <= 8 && r.left < bx)) { best = e; bx = r.left; by = r.top; }
    });
    return best;
  }
  // after Enter on a rail slot the new page gets the focus (it stayed on the rail)
  D.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && H.classList.contains('bf-tv') && D.activeElement && D.activeElement.closest && D.activeElement.closest('.bf-rail .bf-slot[href]')) S.railGo = Date.now();
  }, true);
  window.addEventListener('hashchange', function () {
    if (!S.railGo || Date.now() - S.railGo > 2500) return;
    S.railGo = 0; S.tvLast = null;
    [500, 1100, 2000].forEach(function (t) {
      setTimeout(function () {
        var a = D.activeElement;
        if (a && a !== D.body && !(a.closest && a.closest('.bf-rail'))) return;
        tvGo(tvTopLeft(D.querySelectorAll('.page:not(.hide) .card, .page:not(.hide) .bf-fv-link, .page:not(.hide) .listItem, .page:not(.hide) .itemsContainer button')));
      }, t);
    });
  });
  // a focused poster stays whole on screen (under the top bar, above the bottom edge)
  D.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!H.classList.contains('bf-tv') || !t.classList || !(t.classList.contains('card') || t.classList.contains('bf-fv-link'))) return;
    setTimeout(function () {
      if (D.activeElement !== t) return;
      var r = t.getBoundingClientRect(), topLim = 120 * kpx(), botLim = innerHeight - 24 * kpx();
      if (r.bottom > botLim) window.scrollBy({ top: r.bottom - botLim, behavior: 'smooth' });
      else if (r.top < topLim && r.height < innerHeight - topLim) window.scrollBy({ top: r.top - topLim, behavior: 'smooth' });
    }, 420);
  }, true);
  function kpx() { var k = parseFloat(getComputedStyle(H).getPropertyValue('--bf-kpx')); return k > 0 ? k : innerHeight / 1120; }
  // Favoris (our own grid, Jellyfin's focus manager does not know it): arrows move to the nearest button
  function tvNear(a, k, list) {
    var ra = a.getBoundingClientRect(), ax = ra.left + ra.width / 2, ay = ra.top + ra.height / 2, best = null, bs = 1e9;
    list.forEach(function (e) {
      if (e === a || !tvVis(e)) return;
      var r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, dx = x - ax, dy = y - ay, main, side;
      if (k === 'ArrowDown') { if (r.top < ra.bottom - 4) return; main = dy; side = Math.abs(dx); }
      else if (k === 'ArrowUp') { if (r.bottom > ra.top + 4) return; main = -dy; side = Math.abs(dx); }
      else if (k === 'ArrowRight') { if (r.left < ra.right - 4) return; main = dx; side = Math.abs(dy); }
      else { if (r.right > ra.left + 4) return; main = -dx; side = Math.abs(dy); }
      var sc = main + side * 2.5;
      if (sc < bs) { bs = sc; best = e; }
    });
    return best;
  }
  D.addEventListener('focusin', function (e) {
    var t = e.target;
    if (H.classList.contains('bf-tv') && t.closest && !t.closest('.bf-rail, .bf-cap, .skinHeader, .bf-panel, #bf-hero, .dialogContainer')) S.tvLast = t;
  }, true);
  window.addEventListener('keydown', function (e) {
    if (!H.classList.contains('bf-tv') || !/^Arrow/.test(e.key) || e.defaultPrevented) return;
    var a = D.activeElement, k = e.key;
    if (D.querySelector('.dialogContainer .dialog.opened')) return;   // dialogs: Jellyfin's own
    // the Menu panel: up / down through it, the page behind never takes the focus
    if (H.classList.contains('bf-nav-open')) {
      var pi = [].slice.call(D.querySelectorAll('.bf-panel .bf-pn-x, .bf-panel .bf-pn-i, .bf-panel .bf-pn-ft')).filter(tvVis), pj = pi.indexOf(a);
      if (k === 'ArrowDown') (pi[pj + 1] || pi[pi.length - 1]).focus();
      else if (k === 'ArrowUp') (pi[pj - 1] || pi[0]).focus();
      else if (pj < 0 && pi[1]) pi[1].focus();
      e.preventDefault(); e.stopPropagation();
      return;
    }
    // Favoris: our own moves inside the filters + posters; out of them, up to the top bar / left to the rail
    if (a && a.closest && a.closest('.bf-fvbox')) {
      var fl = [].slice.call(D.querySelectorAll('.bf-fvbox .bf-fv-bar > button, .bf-fvbox .bf-fv-link'));
      var nx = tvNear(a, k, fl);
      if (nx) tvGo(nx);
      else if (k === 'ArrowUp') tvGo(tvFirst(D.querySelectorAll('.bf-cap .bf-tab.on')) || tvTop()[0]);
      else if (k === 'ArrowLeft') tvGo(D.querySelector('.bf-rail .bf-slot.on') || tvRailSlots()[0]);
      e.preventDefault(); e.stopPropagation();
      return;
    }
    // inside the rail: up and down through it, right back to the page
    var slots = tvRailSlots(), i = slots.indexOf(a);
    if (i >= 0) {
      if (k === 'ArrowUp' && i > 0) slots[i - 1].focus();
      else if (k === 'ArrowDown' && i < slots.length - 1) slots[i + 1].focus();
      else if (k === 'ArrowRight') tvGo(tvPage());
      e.preventDefault(); e.stopPropagation();
      return;
    }
    // inside the top bar: left / right along it, down back to the page
    var top = tvTop(), j = top.indexOf(a);
    if (j >= 0) {
      if (k === 'ArrowLeft') { if (j > 0) top[j - 1].focus(); else tvGo(D.querySelector('.bf-rail .bf-slot.on') || slots[0]); }
      else if (k === 'ArrowRight') { if (j < top.length - 1) top[j + 1].focus(); }
      else if (k === 'ArrowDown') tvGo(tvPage());
      else return;
      e.preventDefault(); e.stopPropagation();
      return;
    }
    // anywhere else: let Jellyfin move first; if nothing moved, step out to the rail / the top bar
    setTimeout(function () {
      if (D.activeElement !== a || D.querySelector('.dialogContainer .dialog.opened')) return;
      if (k === 'ArrowLeft') tvGo(D.querySelector('.bf-rail .bf-slot.on') || slots[0]);
      else if (k === 'ArrowUp') {
        var t2 = tvTop(), on = tvFirst(D.querySelectorAll('.bf-cap .bf-tab.on, .skinHeader .headerTabs .emby-tab-button-active'));
        tvGo(on || t2[0]);
      }
    }, 40);
  }, true);

  /* ---------- clock right of the avatar (the TV layout shows its own) ---------- */
  var CLOCK = null;
  try { CLOCK = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }); } catch (x) {}
  var CLOCK_EL = null;
  function tickClock() {
    var c = CLOCK_EL;
    if (!c || !CLOCK) return;
    var t = CLOCK.format(new Date());
    if (c.textContent !== t) c.textContent = t;
  }
  function clockOn() {
    var own = CFG.nav && CFG.nav.top && CFG.nav.top.clock;
    return own != null ? own : !(CFG.top || []).some(function (o) { return o.id === 'clock' && o.on === false; });
  }
  function ensureClock() {
    if (CLOCK_EL && CLOCK_EL.parentNode && !clockOn()) CLOCK_EL.parentNode.removeChild(CLOCK_EL);
    if (H.classList.contains('bf-tv') || !CLOCK || !clockOn()) return;
    var b = D.querySelector('header.MuiAppBar-root button[aria-controls="app-user-menu"]'), c = CLOCK_EL;
    if (!b) return;
    // one element and one timer for the whole session (the header can remount)
    if (!c) { c = CLOCK_EL = el('span', 'bf-clock'); c.id = 'bf-clock'; c.setAttribute('aria-hidden', 'true'); setInterval(tickClock, 10000); }
    if (b.nextSibling !== c) b.parentNode.insertBefore(c, b.nextSibling);
    tickClock();
  }

  /* ---------- rail ---------- */
  // TV: the avatar (it opens the settings) must always be there. Jellyfin shows it once, when it receives the
  // user; if that did not happen (or gave no picture), it is done here from the user the theme has read
  function tvUser() {
    var b = D.querySelector('.skinHeader .headerUserButton'), u = S.user;
    if (!b || !u || !H.classList.contains('bf-tv')) return;
    var cap = D.getElementById('bf-cap'), r = b.getBoundingClientRect();   // the capsule on the line of these buttons
    if (cap && cap.offsetHeight && r.height) { var y = r.top + r.height / 2 - cap.offsetHeight / 2; if (Math.abs(cap.getBoundingClientRect().top - y) > .3) cap.style.top = y + 'px'; }
    if (b.classList.contains('hide')) { b.classList.remove('hide'); b.title = u.Name; }
    if (u.PrimaryImageTag && !b.querySelector('[style*="background-image"]')) {
      b.classList.add('headerUserButtonRound');
      b.innerHTML = '<div class="headerButton headerButtonRight paper-icon-button-light headerUserButtonRound"></div>';
      b.firstChild.style.backgroundImage = 'url("' + ApiClient.getUserImageUrl(u.Id, { type: 'Primary', tag: u.PrimaryImageTag, height: 96 }) + '")';
    }
  }
  function buildRail() {
    var admin = S.user && S.user.Policy && S.user.Policy.IsAdministrator;
    var all = [{ id: 'home', k: 'home', label: T('home'), href: '#/home', icon: 'home' }], box = null;
    var lib = function (v) { all.push({ id: 'lib:' + v.Id, k: 'lib:' + v.Id, label: v.Name, href: libHref(v), icon: libIcon(v) }); };
    S.views.forEach(function (v) { if (v.CollectionType === 'boxsets' && !box) box = v; else lib(v); });
    if (box) lib(box);   // Collections last among the libraries
    all.push({ id: 'search', k: 'search', label: T('search'), href: '#/search', icon: 'search', keep: 1 });
    if (CFG.req) all.push({ id: 'req', k: 'req', label: T('req'), href: REQ, icon: 'req', keep: 1 });
    if (admin) all.push({ id: 'dash', k: 'dash', label: T('dash'), href: '#/dashboard', icon: 'dash', pin: 1 });
    all.push({ id: 'menu', k: 'menu', label: T('menu'), icon: 'menu', act: openPanel, pin: 1 });
    // a space after Home when it comes first; Search, Dashboard and Menu go to the foot when they end the list
    var items = barOrder('side', all), foot = items.length;
    while (foot > 0 && /^(search|req|dash|menu)$/.test(items[foot - 1].id)) foot--;
    items.splice(foot, 0, { grow: 1 });
    if (items[0] && items[0].id === 'home') items.splice(1, 0, { sep: 1 });

    var nav = el('nav', 'bf-rail'); nav.id = 'bf-rail'; nav.setAttribute('aria-label', T('quickMenu'));
    S.rail = [];
    items.forEach(function (it) {
      if (it.sep) { nav.appendChild(el('span', 'bf-sep')); return; }
      if (it.grow) { nav.appendChild(el('span', 'bf-grow')); return; }
      var slot = el(it.href ? 'a' : 'button', 'bf-slot', '<span class="bf-rb">' + ic(it.icon) + '</span><span class="bf-tip">' + esc(it.label) + '</span>');
      if (it.href) slot.href = it.href; else slot.type = 'button';
      if (it.pin) slot.classList.add('bf-pin');
      if (it.keep) slot.classList.add('bf-keep');
      slot.setAttribute('aria-label', it.label);
      var idx = S.rail.length;
      slot.addEventListener('mouseenter', function () { S.anchor = idx; paintRail(); });
      slot.addEventListener('focus', function () { S.anchor = idx; paintRail(); });
      if (it.act) slot.addEventListener('click', it.act);
      it.node = slot; S.rail.push(it); nav.appendChild(slot);
    });
    // pointer leaves the rail: slide back to the page you are on
    nav.addEventListener('mouseleave', function () {
      var home = 0;
      S.rail.forEach(function (it, i) { if (it.k === 'home') home = i; });
      var rest = S.active >= 0 ? S.active : home;
      if (S.anchor !== rest) { S.anchor = rest; paintRail(); }
    });
    D.body.appendChild(nav);
    // TV: the brand mark would sit on the older header's own buttons; it goes to the foot of the rail
    var lg = D.getElementById('bf-logo'), pin = nav.querySelector('.bf-pin');
    if (H.classList.contains('bf-tv') && lg && pin) { lg.tabIndex = -1; nav.insertBefore(lg, pin); }
  }
  function paintRail() {
    S.rail.forEach(function (it, i) {
      var d = Math.min(4, Math.abs(i - S.anchor));
      it.node.setAttribute('data-d', d);
      it.node.classList.toggle('on', i === S.active);
    });
  }

  /* ---------- panel ---------- */
  var panel, scrim;
  function buildPanel() {
    var admin = S.user && S.user.Policy && S.user.Policy.IsAdministrator;
    scrim = el('button', 'bf-scrim'); scrim.type = 'button'; scrim.tabIndex = -1; scrim.setAttribute('aria-label', T('closeMenu'));
    scrim.addEventListener('click', closePanel);
    panel = el('div', 'bf-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', T('menu'));
    var h = '<div class="bf-pn-hd"><span class="bf-mark"></span><span class="bf-wm">' + esc(CFG.name || 'Blackfrost') + '</span>' +
            '<button type="button" class="bf-pn-x" aria-label="' + T('close') + '">' + ic('close') + '</button></div><div class="bf-pn-body">';
    h += '<p class="bf-pn-h">' + T('libs') + '</p>';
    S.views.forEach(function (v) {
      h += '<a class="bf-pn-i" href="' + libHref(v) + '" data-lib="' + v.Id + '">' + ic(libIcon(v)) + esc(v.Name) + ic('chev', 'bf-chev') + '</a>';
    });
    h += '<p class="bf-pn-h">' + T('you') + '</p>' +
         '<a class="bf-pn-i" href="#/search">' + ic('search') + T('search') + '</a>' +
         (CFG.req ? '<a class="bf-pn-i" href="' + REQ + '">' + ic('req') + T('req') + '</a>' : '') +
         '<a class="bf-pn-i" href="#/home?tab=1">' + ic('heart') + T('favs') + '</a>' +
         '<a class="bf-pn-i" href="#/mypreferencesmenu">' + ic('settings') + T('settings') + '</a>' +
         '<button type="button" class="bf-pn-i bf-out">' + ic('out') + T('signOut') + '</button>';
    // server tools: administrators only, under their own heading
    if (admin) h += '<p class="bf-pn-h">' + T('server') + '</p>' +
                    '<a class="bf-pn-i" href="#/dashboard">' + ic('dash') + T('dash') + '</a>' +
                    '<a class="bf-pn-i" href="#/metadata">' + ic('meta') + T('metaMgr') + '</a>';
    h += '</div>';
    var av = S.user && S.user.PrimaryImageTag ? ApiClient.getUserImageUrl(S.user.Id, { type: 'Primary', tag: S.user.PrimaryImageTag, maxWidth: 80 }) : '';
    h += '<a class="bf-pn-ft" href="#/userprofile?userId=' + (S.user ? S.user.Id : '') + '">' + (av ? '<img src="' + av + '" alt="">' : '<span class="bf-av">' + esc(((S.user && S.user.Name) || '').charAt(0).toUpperCase()) + '</span>') +
         '<span><b>' + esc(S.user ? S.user.Name : '') + '</b><span>' + T('profile') + '</span></span></a>';
    panel.innerHTML = h;
    panel.querySelector('.bf-pn-x').addEventListener('click', closePanel);
    panel.querySelector('.bf-out').addEventListener('click', function () {
      closePanel();
      // Jellyfin's user menu is not in the page while closed: sign out through Jellyfin itself
      if (window.Dashboard && typeof Dashboard.logout === 'function') Dashboard.logout();
      else ApiClient.logout().then(function () { location.hash = '#/login'; });
    });
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) closePanel(); });
    D.body.appendChild(scrim); D.body.appendChild(panel);
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });
  }
  // keyboard / remote: the focus goes into the panel, and back to the Menu button when it closes
  function openPanel() {
    H.classList.add('bf-nav-open');
    var f = D.querySelector('.bf-panel .bf-pn-i');
    if (f) [30, 180, 420].forEach(function (t) {
      setTimeout(function () { var a = D.activeElement; if (H.classList.contains('bf-nav-open') && !(a && a.closest && a.closest('.bf-panel'))) f.focus({ preventScroll: true }); }, t);
    });
  }
  function closePanel() {
    var inside = D.activeElement && D.activeElement.closest && D.activeElement.closest('.bf-panel');
    H.classList.remove('bf-nav-open');
    if (inside) { var m = D.querySelector('.bf-rail .bf-slot.bf-pin:last-child, .bf-rail button.bf-slot'); if (m) m.focus({ preventScroll: true }); }
  }

  /* ---------- billboard ---------- */
  var hero;
  function buildHero() {
    hero = el('div', 'bf-hero');
    hero.id = 'bf-hero';
    hero.innerHTML = '<div class="bf-hero-media"><i class="bf-l"></i><i class="bf-l"></i></div><div class="bf-hero-scrim"></div><div class="bf-hero-fade"></div>' +
      '<div class="bf-hero-in"><p class="bf-kick"></p><h1 class="bf-title"></h1><div class="bf-meta"></div><p class="bf-syn"></p>' +
      '<div class="bf-acts"><button type="button" class="bf-bt bf-pri" data-a="play">' + ic('play') + '<span>' + T('play') + '</span></button>' +
      '<a class="bf-bt bf-gh" data-a="details">' + T('details') + '</a>' +
      '<button type="button" class="bf-bt bf-btic bf-seen" data-a="seen" aria-label="' + T('markSeen') + '">' + ic('check') + '</button>' +
      '<button type="button" class="bf-bt bf-btic bf-fav" data-a="fav" aria-label="' + T('fav') + '">' + ic('heart') + '</button></div>' +
      '<div class="bf-prog"><div class="bf-reel"><i></i></div><span></span></div></div>';
    hero.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a'), c = S.heroCard, q;
      if (a === 'details') return;   // plain link
      if (!c && S.heroRandom && S.heroRandom.Id) {   // random title: no card to forward to
        var it = S.heroRandom, uid = ApiClient.getCurrentUserId(), ud = it.UserData || (it.UserData = {});
        if (a === 'play') { try { sessionStorage.setItem('bf-autoplay', it.Id + '|' + Date.now()); } catch (x) {} location.hash = '#/details?id=' + it.Id + '&serverId=' + (it.ServerId || ''); }
        if (a === 'seen') (ud.Played ? ApiClient.markUnplayed(uid, it.Id) : ApiClient.markPlayed(uid, it.Id, new Date())).then(function (r) { if (r) it.UserData = r; heroState(null); });
        if (a === 'fav') ApiClient.updateFavoriteStatus(uid, it.Id, !ud.IsFavorite).then(function (r) { if (r) it.UserData = r; heroState(null); });
        return;
      }
      if (!c) return;
      if (a === 'play') q = c.querySelector('button[data-action="resume"], button[data-action="play"]');
      if (a === 'seen') q = c.querySelector('button[is="emby-playstatebutton"]');
      if (a === 'fav') q = c.querySelector('button[is="emby-ratingbutton"]');
      if (q) { q.click(); if (a !== 'play') setTimeout(function () { heroState(c); }, 500); }
    });
  }
  function homeTab() { return D.querySelector('#indexPage:not(.hide) #homeTab'); }
  function ensureHero() {
    var t = homeTab();
    if (!t || CFG.hero === false) return;
    if (hero.parentNode !== D.body) D.body.appendChild(hero);
    measurePeek(); preloadHero();
    // default: first Continue Watching item, else first Next Up item
    tagHome();
    if (FEAT) {   // the settings ask for a random title, or the newest one, whatever there is to resume
      if (S.heroRandom || (S.randomFail && Date.now() - S.randomFail < 60000) || (S.heroCard && !S.heroAuto)) return;
      if (FEAT === 'random' && S.fromCache && S.cacheIt && S.cacheRnd) { S.fromCache = false; S.heroRandom = S.cacheIt; S.heroCard = null; S.heroId = S.cacheIt.Id; heroState(null); randomHero(true); }
      else randomHero();
      return;
    }
    var best = t.querySelector('.homeSectionsContainer > [data-bf-sec="resume"]:not(.hide) .card[data-id]') ||
               t.querySelector('.homeSectionsContainer > [data-bf-sec="nextup"]:not(.hide) .card[data-id]');
    if (!best) {
      // nothing to resume: once both rows are known to be empty, show a random title
      var rows = [].slice.call(t.querySelectorAll('.homeSectionsContainer > [data-bf-sec="resume"], .homeSectionsContainer > [data-bf-sec="nextup"]')), allHidden = rows.every(function (x) { return x.classList.contains('hide'); });
      // (both rows start hidden while loading, so wait until the page has cards and the rows stayed empty ~1 s)
      if (allHidden && !S.heroRandom && !S.emptyAsk && !(S.randomFail && Date.now() - S.randomFail < 60000) && t.querySelector('.homeSectionsContainer .card')) {
        // ask the server rather than trusting the rows (they can still be loading): a random title, and the
        // random picture kept for the next launch, only when there is really nothing to resume or up next
        S.emptyAsk = true;
        var uid = ApiClient.getCurrentUserId();
        Promise.all([
          ApiClient.getResumableItems(uid, { Limit: 1, MediaTypes: 'Video', EnableTotalRecordCount: false }),
          ApiClient.getNextUpEpisodes({ UserId: uid, Limit: 1, EnableTotalRecordCount: false })
        ]).then(function (r) {
          S.emptyAsk = false;
          var any = r.some(function (x) { return x && x.Items && x.Items.length; });
          // the rows are on their way: their first card will be the billboard (unless this home hides those rows)
          if (any && (S.emptyTries = (S.emptyTries || 0) + 1) < 4) { setTimeout(ensureHero, 900); return; }
          if (S.heroRandom || !homeTab()) return;
          // the picture painted at boot already is a "random" one: keep it instead of swapping
          if (any) { S.noCache = true; return randomHero(); }   // rows hidden on this home: a random title, but nothing kept for the next launch
          // reuse the boot picture only if it was a random title (not an old Continue Watching item)
          if (S.fromCache && S.cacheIt && S.cacheRnd) { S.fromCache = false; S.heroRandom = S.cacheIt; S.heroCard = null; S.heroId = S.cacheIt.Id; heroState(null); randomHero(true); }
          else randomHero();
        }, function () { S.emptyAsk = false; });
      }
      return;
    }
    S.heroRandom = null; S.noCache = false; S.emptyTries = 0;
    // same page re-rendered: keep the item that was showing if it is still there
    if (S.heroCard && !D.contains(S.heroCard) && S.heroId) {
      var same = t.querySelector('.homeSectionsContainer > [data-bf-sec="resume"] .card[data-id="' + S.heroId + '"], .homeSectionsContainer > [data-bf-sec="nextup"] .card[data-id="' + S.heroId + '"]');
      if (same && !S.heroAuto) { S.heroCard = same; heroState(same); return; }
    }
    if (!S.heroCard || !D.contains(S.heroCard) || (S.heroAuto && best !== S.heroCard)) { S.heroAuto = true; showHero(best); }
  }
  // later = true: pick the NEXT random title, preload its picture and keep it for the next visit
  // (the one on screen stays: a different title every launch, never a swap under your eyes)
  function randomHero(later) {
    if (!later) S.heroRandom = 'pending';
    ApiClient.getItems(ApiClient.getCurrentUserId(), {
      SortBy: FEAT === 'latest' ? 'DateCreated' : 'Random', SortOrder: FEAT === 'latest' ? 'Descending' : 'Ascending', IncludeItemTypes: 'Movie,Series', Recursive: true, ImageTypes: 'Backdrop',
      Limit: 1, Fields: 'Overview,ProductionYear,OfficialRating,CommunityRating,RunTimeTicks'
    }).then(function (r) {
      var it = r && r.Items && r.Items[0];
      if (later) {
        if (!it || !it.BackdropImageTags || !it.BackdropImageTags.length || (S.cacheIt && it.Id === S.cacheIt.Id)) return;
        var w2 = Math.min(2560, Math.round(Math.max(innerWidth, 1280) * (window.devicePixelRatio || 1)));
        var u2 = ApiClient.getImageUrl(it.Id, { type: 'Backdrop', index: 0, tag: it.BackdropImageTags[0], maxWidth: w2, quality: 80 });
        var pre = new Image();
        pre.onload = function () { try { localStorage.setItem('bf-hero:' + ApiClient.getCurrentUserId(), JSON.stringify({ url: u2, kick: T('discover'), rnd: 1, it: it })); } catch (x) {} };
        pre.src = u2;
        return;
      }
      if (!it) { S.heroRandom = null; S.randomFail = Date.now(); return; }
      S.heroRandom = it; S.heroCard = null; S.heroId = it.Id; S.shownId = it.Id; S.heroAuto = true;
      var req = ++S.heroReq, w = Math.min(2560, Math.round(Math.max(innerWidth, 1280) * (window.devicePixelRatio || 1)));
      var url = ApiClient.getImageUrl(it.Id, { type: 'Backdrop', index: 0, tag: it.BackdropImageTags[0], maxWidth: w, quality: 80 });
      var img = new Image();
      img.onload = img.onerror = function () { if (req === S.heroReq) paintHero(it, null, url, T(FEAT === 'latest' ? 'latest' : 'discover')); };
      img.src = url;
    }, function () { if (!later) { S.heroRandom = null; S.randomFail = Date.now(); } });
  }
  // the row under the billboard decides how much of the first screen it needs
  function measurePeek() {
    var t = homeTab(); if (!t) return;
    tagHome();
    var sec = t.querySelector('.homeSectionsContainer > [data-bf-sec="resume"]:not(.hide)') || t.querySelector('.homeSectionsContainer > [data-bf-sec="nextup"]:not(.hide)') ||
              t.querySelector('.homeSectionsContainer > [data-bf-sec="latest"] .verticalSection:not(.hide)');
    // the Continue Watching row has a bare title (no .sectionTitleContainer around it)
    var a = sec && sec.querySelector('.sectionTitleContainer, .sectionTitle'), b = sec && sec.querySelector('.emby-scroller');
    if (!a || !b) return;
    // from the row's title to the bottom of the first card's text (the scroller below it is only room for the
    // hover zoom): the text ends 18 px above the window's bottom edge
    var f = sec.querySelector('.card .cardFooter, .card .cardBox'), end = f ? f.getBoundingClientRect().bottom : b.getBoundingClientRect().bottom;
    var h = Math.round(end - a.getBoundingClientRect().top + 18);
    if (h > 120 && Math.abs(h - (S.peek || 0)) > 2) { S.peek = h; H.style.setProperty('--bf-row-peek', h + 'px'); fitHero(); }
  }
  // the billboard text sits on the first row; when the screen is short for it (TV, whose rows are tall,
  // a low window) it would climb under the top bar: the title takes the lines it needs, then a smaller
  // size, and is cut only when even that has no room left
  function fitHero() {
    var inn = hero && hero.classList.contains('ready') && hero.querySelector('.bf-hero-in');
    if (!inn) return;
    // measured as at the top of the page: the billboard scrolls with the page, the top bar does not. Measured
    // on screen while scrolled, the text looked as if under the bar, the first row moved down, and a pointer
    // resting on the rows switched the billboard back and forth with the page jumping each time
    var y = window.pageYOffset || 0, lim = 0, top = function () { return inn.getBoundingClientRect().top + y; };
    // the browser note (blackfrost-login.js) sits under the top bar: the billboard clears it too
    [].forEach.call(D.querySelectorAll('.bf-cap, .skinHeader, #bf-webnote.bf-wn-home:not(.out)'), function (x) {
      var r = x.getBoundingClientRect(), b = r.bottom + (getComputedStyle(x).position === 'fixed' ? 0 : y);
      if (r.height && b > lim) lim = b;
    });
    lim += 16;
    var ti = inn.querySelector('.bf-title');
    inn.classList.remove('bf-fit1');
    ti.style.removeProperty('--bf-tl');
    if (S.peek) H.style.setProperty('--bf-row-peek', S.peek + 'px');
    if (top() >= lim) return;
    inn.classList.add('bf-fit1');
    if (top() < lim) {
      var lh = parseFloat(getComputedStyle(ti).lineHeight) || 1;
      ti.style.setProperty('--bf-tl', Math.max(1, Math.floor((ti.offsetHeight - (lim - top()) + 1) / lh)));
    }
    // still too tall (a very low window): the first row moves down by what is missing, text and row together
    var miss = lim - top();
    if (miss > 0 && S.peek) H.style.setProperty('--bf-row-peek', Math.max(0, S.peek - Math.ceil(miss)) + 'px');
  }
  function heroState(card) {
    if (!card) {
      var ud = (S.heroRandom && S.heroRandom.UserData) || {};
      hero.querySelector('.bf-seen').classList.toggle('on', !!ud.Played);
      hero.querySelector('.bf-fav').classList.toggle('on', !!ud.IsFavorite);
      return;
    }
    var seen = card.querySelector('.playstatebutton-icon-played'), fav = card.querySelector('.ratingbutton-icon-withrating');
    hero.querySelector('.bf-seen').classList.toggle('on', !!seen);
    hero.querySelector('.bf-fav').classList.toggle('on', !!fav);
  }
  // id → { it, url, ready } : one request per item, pictures preloaded before they are needed
  var heroCache = {};
  function heroData(id) {
    var c = heroCache[id];
    if (c) return c.p;
    c = heroCache[id] = {};
    c.p = ApiClient.getItem(ApiClient.getCurrentUserId(), id).then(function (it) {
      var bid = null, tag = null;
      if (it.BackdropImageTags && it.BackdropImageTags.length) { bid = it.Id; tag = it.BackdropImageTags[0]; }
      else if (it.ParentBackdropItemId && it.ParentBackdropImageTags && it.ParentBackdropImageTags.length) { bid = it.ParentBackdropItemId; tag = it.ParentBackdropImageTags[0]; }
      var w = Math.min(2560, Math.round(Math.max(innerWidth, 1280) * (window.devicePixelRatio || 1)));   // sits under gradients: 2560 is plenty
      var url = bid ? ApiClient.getImageUrl(bid, { type: 'Backdrop', index: 0, tag: tag, maxWidth: w, quality: 80 })
                    : ApiClient.getImageUrl(it.Id, { type: 'Primary', maxWidth: 1600 });
      return new Promise(function (res) {
        var img = new Image();
        img.onload = img.onerror = function () { c.it = it; c.url = url; res(c); };
        img.src = url;
      });
    }, function (e) { delete heroCache[id]; throw e; });
    return c.p;
  }
  // after the first billboard is on screen, warm the next ones one at a time (never competes with what you see)
  function preloadHero() {
    if (!S.shownId) return;
    var t = homeTab(); if (!t) return;
    var ids = [].map.call(t.querySelectorAll('.homeSectionsContainer > [data-bf-sec="resume"] .card[data-id], .homeSectionsContainer > [data-bf-sec="nextup"] .card[data-id]'),
      function (c) { return c.getAttribute('data-id'); }).slice(0, 4);
    var key = ids.join();
    if (!ids.length || key === S.preloaded) return;
    S.preloaded = key;
    (function next(i) { if (i < ids.length) heroData(ids[i]).then(function () { next(i + 1); }, function () { next(i + 1); }); })(0);
  }
  function showHero(card) {
    var id = card.getAttribute('data-id');
    if (!id) return;
    S.heroCard = card;
    if (S.fromCache) {   // boot picture from the last visit
      S.fromCache = false;
      if (id === S.shownId) {   // same title: refresh its data in place, no visible swap
        S.heroId = id; var rq = ++S.heroReq;
        heroData(id).then(function (c) { if (rq === S.heroReq) paintHero(c.it, card, c.url, null, true); }, function () {});
        return;
      }
      S.shownId = null;
    }
    if (id === S.shownId) { S.heroId = id; ++S.heroReq; heroState(card); return; }   // already on screen
    S.heroId = id;
    var req = ++S.heroReq;
    heroData(id).then(function (c) {
      if (req !== S.heroReq) return;
      S.shownId = id;
      paintHero(c.it, card, c.url);
    }, function () { if (req === S.heroReq) S.heroId = S.shownId; });
  }
  function paintHero(it, card, url, kick, quiet) {
    var ls = hero.querySelectorAll('.bf-l'), cur = hero.querySelector('.bf-l.on') || ls[1], nxt = cur === ls[0] ? ls[1] : ls[0];
    if (!quiet || cur.style.backgroundImage.indexOf(url) < 0) {
      nxt.style.backgroundImage = 'url("' + url + '")';
      nxt.classList.add('on'); cur.classList.remove('on');
    }

    var sec = card && card.closest('.verticalSection'), st = sec && sec.querySelector('.sectionTitle');
    hero.querySelector('.bf-kick').textContent = kick || (st ? st.textContent.replace(/\s+/g, ' ').trim() : '');
    // the last two words of a long title stay together: no lone word on the last line
    hero.querySelector('.bf-title').textContent = (it.SeriesName || it.Name || '').replace(/^(\S+\s+\S+\s+.*\S)\s+(\S+)$/, function (m, a, b) {
      var w = a.split(/\s+/).pop();
      return w.length + b.length < 22 ? a + '\u00a0' + b : m;
    });
    var m = [];
    if (it.Type === 'Episode') m.push('<span class="bf-ep">S' + (it.ParentIndexNumber || 0) + ' · E' + (it.IndexNumber || 0) + ' — ' + esc(it.Name) + '</span>');
    if (it.ProductionYear) m.push('<span>' + it.ProductionYear + '</span>');
    if (it.RunTimeTicks) m.push('<span>' + Math.round(it.RunTimeTicks / 6e8) + ' min</span>');
    if (it.OfficialRating) m.push('<span><span class="bf-rate">' + esc(it.OfficialRating) + '</span></span>');
    if (it.CommunityRating) m.push('<span>★ ' + it.CommunityRating.toFixed(1) + '</span>');
    hero.querySelector('.bf-meta').innerHTML = m.join('');
    // no synopsis on the billboard (title, facts and buttons only): .bf-syn stays empty and hidden
    hero.querySelector('.bf-syn').textContent = '';
    hero.querySelector('.bf-gh').href = '#/details?id=' + it.Id + '&serverId=' + (it.ServerId || '');
    var ud = it.UserData || {}, pct = ud.PlayedPercentage || 0, resume = ud.PlaybackPositionTicks > 0;
    hero.querySelector('.bf-pri span').textContent = resume ? T('resume') : T('play');
    var pr = hero.querySelector('.bf-prog');
    pr.style.display = resume ? '' : 'none';
    pr.querySelector('i').style.width = pct + '%';
    pr.querySelector('span').textContent = it.RunTimeTicks ? T('minLeft', Math.max(1, Math.round((it.RunTimeTicks - ud.PlaybackPositionTicks) / 6e8))) : '';
    hero.classList.add('ready');
    tvFirstFocus();
    if (!quiet) { hero.querySelector('.bf-hero-in').classList.remove('swap'); void hero.offsetWidth; hero.querySelector('.bf-hero-in').classList.add('swap'); }
    heroState(card);
    fitHero();
    // a random title on screen: the phone billboard shows the same one for the rest of this app session
    if (kick === T('discover')) try { sessionStorage.setItem('bf-mh', it.Id); } catch (x) {}
    // the default title (not one picked by hovering) is remembered: painted at boot next time
    if (S.heroAuto && !S.noCache && !S.booting) try {
      localStorage.setItem('bf-hero:' + ApiClient.getCurrentUserId(), JSON.stringify({ url: url, kick: hero.querySelector('.bf-kick').textContent, rnd: S.heroRandom && S.heroRandom.Id === it.Id ? 1 : 0, it: {
        Id: it.Id, ServerId: it.ServerId, Type: it.Type, Name: it.Name, SeriesName: it.SeriesName, ParentIndexNumber: it.ParentIndexNumber,
        IndexNumber: it.IndexNumber, ProductionYear: it.ProductionYear, RunTimeTicks: it.RunTimeTicks, OfficialRating: it.OfficialRating,
        CommunityRating: it.CommunityRating, Overview: it.Overview, UserData: it.UserData } }));
    } catch (x) {}
  }
  function cachedHero() {
    var c = null;
    try { c = JSON.parse(localStorage.getItem('bf-hero:' + ApiClient.getCurrentUserId())); } catch (x) {}
    if (!c || !c.it || !c.url || !route().home) return;
    D.body.appendChild(hero);
    S.booting = true; paintHero(c.it, null, c.url, c.rnd ? T('discover') : c.kick); S.booting = false;   // painting the cached copy does not rewrite it
    S.shownId = c.it.Id; S.cacheIt = c.it; S.fromCache = true; S.cacheRnd = !!c.rnd;   // the live data replaces it as soon as the rows are there
  }
  // rows that slide under a pointer at rest are not a choice (seen: the billboard changed by itself on arrival)
  var ptr = { x: -1, y: -1, t: 0 };
  D.addEventListener('mousemove', function (e) { if (e.screenX !== ptr.x || e.screenY !== ptr.y) { ptr.x = e.screenX; ptr.y = e.screenY; ptr.t = Date.now(); } }, { capture: true, passive: true });
  function onOver(e) {
    if (e.type === 'mouseover' && e.screenX === ptr.x && e.screenY === ptr.y && Date.now() - ptr.t > 400) return;
    var c = e.target.closest && e.target.closest('.card[data-id]');
    if (!c || c === S.heroCard || !c.matches(HERO_CARDS)) return;
    clearTimeout(S.heroTimer);
    S.heroTimer = setTimeout(function () { S.heroAuto = false; showHero(c); }, 140);
  }
  function onScroll() {
    if (S.tick) return;
    S.tick = requestAnimationFrame(function () {
      S.tick = 0;
      var v = Math.min(1, Math.max(0, (window.pageYOffset || 0) / (innerHeight * 0.75))).toFixed(3);
      if (v === S.fadeV) return;
      S.fadeV = v;
      if (hero) hero.classList.toggle('bf-gone', v === '1.000');   // picture covered: stop its drift
      // only the three layers that use it (setting it on <html> restyled the whole page every frame)
      [hero, D.querySelector('header.MuiAppBar-root'), D.querySelector('.backgroundContainer'), D.querySelector('.bf-rq-bd')].forEach(function (e) {
        if (e) e.style.setProperty('--bf-fade', v);
      });
    });
  }

  /* ---------- rows that fit on screen: no ‹ › buttons ---------- */
  function markScroll() {
    // all reads first, then all writes (one layout pass)
    var todo = [];
    D.querySelectorAll('.pageTabContent.is-active .verticalSection').forEach(function (sec) {
      var sc = sec.querySelector('.emby-scroller'), sl = sc && sc.querySelector('.scrollSlider');
      if (!sl || !sc.clientWidth) return;
      var fits = sl.scrollWidth <= sc.clientWidth + 2;
      if (sec.classList.contains('bf-fits') !== fits) todo.push([sec, fits]);
    });
    todo.forEach(function (t) { t[0].classList.toggle('bf-fits', t[1]); });
  }

  /* ---------- "<library>, ajouts récents" rows ---------- */
  var LATEST = [/^(.+), ajouts récents$/i, /^Récemment ajoutés? dans (.+)$/i, /^Recently added in (.+)$/i, /^Latest (.+)$/i];
  // the row title opens the library itself (All tab), sorted by newest added — not Jellyfin's Suggestions tab.
  // retitle: desktop only (library name as eyebrow); the phone keeps Jellyfin's title
  function decorateLatest(retitle) {
    D.querySelectorAll('#homeTab .sectionTitleTextButton:not([data-bf])').forEach(function (a) {
      var h2 = a.querySelector('.sectionTitle'), txt = h2 ? h2.textContent.trim() : '', m = null;
      a.setAttribute('data-bf', '1');
      for (var i = 0; i < LATEST.length && !m; i++) m = txt.match(LATEST[i]);
      if (!m) return;
      if (retitle !== false) { h2.innerHTML = '<span class="bf-eyebrow">' + esc(m[1]) + '</span>' + T('latest'); a.classList.add('bf-latest'); }
      a.setAttribute('href', a.getAttribute('href').replace(/&tab=\d+/, ''));
      a.addEventListener('click', function () {
        var h = a.getAttribute('href'), id = (h.match(/topParentId=([0-9a-f]{32})/i) || [])[1],
            t = (h.match(/collectionType=(\w+)/) || [])[1], view = t === 'tvshows' ? 'series' : t === 'movies' ? 'movies' : null;
        if (!id || !view) return;
        // the library view keeps its sort in localStorage under "<view> - <libraryId>" [checked on 12.4]
        var key = view + ' - ' + id, cur = {};
        try { cur = JSON.parse(localStorage.getItem(key)) || {}; } catch (x) { cur = {}; }
        // same meaning as the sort bar's "Récents": newest episode added for series
        cur.SortBy = view === 'series' ? ['DateLastContentAdded', 'SortName'] : ['DateCreated', 'SortName']; cur.SortOrder = 'Descending'; cur.StartIndex = 0;
        if (!cur.ViewMode) { cur.ViewMode = 'grid'; cur.ImageType = 'Primary'; cur.ShowTitle = true; cur.ShowYear = true; cur.CardLayout = false; }
        try { localStorage.setItem(key, JSON.stringify(cur)); } catch (x) {}
      }, true);
    });
  }

  /* ---------- details page: light up the library it belongs to ---------- */
  function detailLibrary(id) {
    var req = ++S.detailReq;
    if (!ApiClient.getAncestorItems) return;
    S.anc = S.anc || {};
    (S.anc[id] = S.anc[id] || ApiClient.getAncestorItems(id, ApiClient.getCurrentUserId())).then(function (list) {
      if (req !== S.detailReq) return;
      // a collection's page: its ancestor is the Collections view, lit in the capsule (it has no rail slot)
      var ids = list.map(function (x) { return x.Id; });
      D.querySelectorAll('#bf-cap .bf-tab[data-k="box"]').forEach(function (a) { if (ids.indexOf(a.getAttribute('data-lib')) >= 0) a.classList.add('on'); });
      for (var i = 0; i < list.length; i++) {
        for (var j = 0; j < S.rail.length; j++) {
          if (S.rail[j].k === 'lib:' + list[i].Id) { S.active = j; S.anchor = j; paintRail(); return; }
        }
      }
      homeAnchor();   // no library (a person, a collection…): settle on Home, not on the previous page's slot
    }, homeAnchor);
    function homeAnchor() {
      if (req !== S.detailReq) return;
      S.active = -1;
      S.rail.forEach(function (it, i) { if (it.k === 'home') S.anchor = i; });
      paintRail();
    }
  }
  function autoplay() {
    var id = null;
    try { id = sessionStorage.getItem('bf-autoplay'); } catch (x) {}
    // "id|time": a request older than 15 s is dropped (the Play button never showed up)
    var parts = (id || '').split('|');
    if (parts[1] && Date.now() - +parts[1] > 15000) { try { sessionStorage.removeItem('bf-autoplay'); } catch (x) {} return; }
    id = parts[0];
    if (!id || location.hash.indexOf(id) < 0) return;
    var b = D.querySelector('#itemDetailPage:not(.hide) .btnPlay:not(.hide)');
    if (b) { try { sessionStorage.removeItem('bf-autoplay'); } catch (x) {} b.click(); }
  }
  function playing() {
    return /^#\/video/.test(location.hash) || !!D.querySelector('#videoOsdPage:not(.hide), .videoPlayerContainer:not(.hide)');
  }

  /* ---------- library view row: first tab reads "All" (CSS), drop Suggestions / Favorites /
     Collections / Studios / Playlists. MUI items carry no id, only their label (French or
     English depending on the client); the first item is never dropped (in a Collections
     library it is the "All" view itself) ---------- */
  var VIEW_HIDE = /^(suggestions|favorites|favoris|collections|studios|playlists|listes de lecture|r[ée]seaux( tv)?|(tv )?networks|[ée]pisodes|[àa] venir|upcoming)$/i;
  function trimViews() {
    var li = D.querySelectorAll('#library-view-menu .MuiMenuItem-root');
    // TV layout: the library tabs are Jellyfin's older header tabs
    if (!li.length && route().lib) li = D.querySelectorAll('.skinHeader .headerTabs .emby-tab-button');
    for (var i = 0; i < li.length; i++) {
      var v = i > 0 && VIEW_HIDE.test(li[i].textContent.trim()) ? 'x' : '1';
      if (li[i].getAttribute('data-bf-v') !== v) li[i].setAttribute('data-bf-v', v);
    }
  }

  /* ---------- library sort: newest year first by default + order flip button ---------- */
  // The library view reads its settings from localStorage "<view> - <libraryId>" when it
  // mounts [checked on 12.4]. Seeded once per library, only if the user has none yet.
  var SORT_YEAR = ['ProductionYear', 'PremiereDate', 'SortName'];
  function sortKey(h) {
    var m = (h || location.hash).match(/^#\/(movies|tv)\?(?:.*&)?topParentId=([0-9a-f]{32})/i);
    return m ? (m[1].toLowerCase() === 'tv' ? 'series' : 'movies') + ' - ' + m[2] : null;
  }
  function seedSort(h) {
    var k = sortKey(h);
    if (!k) return;
    try {
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, JSON.stringify({ SortBy: SORT_YEAR, SortOrder: 'Descending', StartIndex: 0, ViewMode: 'grid', ImageType: 'Primary', ShowTitle: true, ShowYear: true, CardLayout: false }));
    } catch (x) {}
  }
  // runs before the router renders the next page
  seedSort();
  window.addEventListener('hashchange', function (e) { seedSort('#' + (e.newURL.split('#')[1] || '')); }, true);

  var ARROW_DN = '<path d="M20 12l-1.41-1.41L13 16.17V4h-2v12.17l-5.58-5.59L4 12l8 8 8-8z"/>',
      ARROW_UP = '<path d="M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z"/>';
  // quick sorts shown next to the view tabs; labels of Jellyfin's sort menu in French / English
  var SORTS = [
    { k: 'year', label: 'sortYear', short: 'sortYearShort', re: /^(date de sortie|release date|premiere date)$/i, by: SORT_YEAR },
    // series libraries have no plain "date added": newest episode added is what "Ajouts récents" means there
    { k: 'added', label: 'sortAdded', short: 'sortAddedShort', re: /^(date d'ajout|date added|date d'ajout de l'[ée]pisode|date episode added)$/i, by: ['DateCreated', 'SortName'], tvBy: ['DateLastContentAdded', 'SortName'] }
  ];
  function sortButton() {
    var ic = D.querySelector('header.MuiAppBar-root button svg[data-testid="SortByAlphaIcon"]');
    return ic ? ic.closest('button') : null;
  }
  function readStored() {
    var k = sortKey(), o = null;
    try { o = k && JSON.parse(localStorage.getItem(k)); } catch (x) {}
    var by = o && o.SortBy ? String(o.SortBy[0] || o.SortBy) : '';
    return { k: by === 'DateCreated' || by === 'DateLastContentAdded' ? 'added' : by === 'ProductionYear' ? 'year' : null,
             order: o && o.SortOrder === 'Descending' ? 'Descending' : 'Ascending' };
  }
  // the library view only reads its settings when it mounts: keep the stored copy in step
  // so the next visit (and this bar) match what is on screen
  function storeSort(k, order) {
    var key = sortKey(), o = {};
    if (!key) return;
    try { o = JSON.parse(localStorage.getItem(key)) || {}; } catch (x) { o = {}; }
    for (var i = 0; i < SORTS.length; i++) if (SORTS[i].k === k) o.SortBy = (/^series/.test(key) && SORTS[i].tvBy) || SORTS[i].by;
    o.SortOrder = order; o.StartIndex = 0;
    try { localStorage.setItem(key, JSON.stringify(o)); } catch (x) {}
  }
  function paintSortBar(st) {
    var bar = D.getElementById('bf-sortbar');
    if (!bar) return;
    S.sortState = st;
    bar.querySelectorAll('[data-s]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-s') === st.k); });
    var dir = bar.querySelector('.bf-sb-dir');
    dir.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (st.order === 'Descending' ? ARROW_DN : ARROW_UP) + '</svg>';
    dir.title = st.order === 'Descending' ? T('desc') : T('asc');
  }
  function makeSortBar(go) {
    var bar = D.createElement('div');
    bar.id = 'bf-sortbar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', T('sort'));
    bar.innerHTML = SORTS.map(function (x) { return '<button type="button" data-s="' + x.k + '" data-short="' + esc(T(x.short)) + '">' + esc(T(x.label)) + '</button>'; }).join('') +
                    '<button type="button" class="bf-sb-dir" aria-label="' + T('reverse') + '"></button>';
    bar.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (!b) return;
      go(b.classList.contains('bf-sb-dir') ? null : b.getAttribute('data-s'));
    });
    return bar;
  }
  // greyed out and out of the focus order (disabled), but still in place
  function barOff(bar, off) {
    bar.classList.toggle('bf-off', off);
    [].forEach.call(bar.querySelectorAll('button'), function (x) { if (x.disabled !== off) x.disabled = off; });
  }
  function ensureSortBar() {
    var paper = D.querySelector('#library-view-menu .MuiPaper-root'), bar = D.getElementById('bf-sortbar');
    // the bar never changes shape from one view to the next (desktop, phone): where sorting does not apply
    // (Genres, Suggestions…) the quick sorts stay in place, greyed out
    var off = !sortButton() || !sortKey();
    if (!paper) { if (bar) bar.parentNode.removeChild(bar); return; }
    var home = S.p1x && S.p1x.parentNode === paper ? S.p1x : paper;   // phone: page 1 of the bottom bar
    if (bar && bar.parentNode === home && bar.__bfHash === location.hash && bar.__bfOff === off) return;
    if (!bar) { bar = makeSortBar(sortMenu); watchSortMenu(); }
    bar.__bfHash = location.hash; bar.__bfOff = off;
    if (bar.parentNode !== home) home.insertBefore(bar, home === paper ? null : home.firstChild);
    barOff(bar, off);
    paintSortBar(off ? { k: null, order: (S.sortState && S.sortState.order) || 'Descending' } : readStored());
  }
  function menuState(items) {
    var on = null, k = null;
    for (var i = 0; i < items.length; i++) if (items[i].querySelector('svg')) on = items[i];
    if (!on) return null;
    var t = on.textContent.trim(), ic = on.querySelector('svg').getAttribute('data-testid') || '';
    for (var j = 0; j < SORTS.length; j++) if (SORTS[j].re.test(t)) k = SORTS[j].k;
    return { li: on, k: k, order: /Downward/.test(ic) ? 'Descending' : 'Ascending' };
  }
  // drive Jellyfin's own sort menu out of sight: k = quick sort to select (newest first),
  // null = flip the current order. Clicking the checked option again flips the order.
  function sortMenu(k) {
    var b = sortButton();
    if (!b || S.sorting) return;
    S.sorting = true;
    H.classList.add('bf-sortauto');
    b.click();
    var n = 0, items = function () { return D.querySelectorAll('#sort-popover li[role="menuitem"]'); };
    var finish = function (st) {
      if (st) { storeSort(st.k, st.order); paintSortBar({ k: st.k, order: st.order }); }
      var bd = D.querySelector('#sort-popover > div[aria-hidden="true"]');
      if (bd) bd.click();
      setTimeout(function () { H.classList.remove('bf-sortauto'); S.sorting = false; }, 260);
    };
    var later = function (f) { setTimeout(f, 90); };
    (function wait() {
      var st = menuState(items());
      if (!st) { if (++n < 40) return setTimeout(wait, 25); return finish(null); }
      if (!k) { st.li.click(); return later(function () { finish(menuState(items())); }); }
      var target = null, list = items(), def = null;
      for (var i = 0; i < SORTS.length; i++) if (SORTS[i].k === k) def = SORTS[i];
      for (var j = 0; j < list.length; j++) if (def.re.test(list[j].textContent.trim())) target = list[j];
      if (!target) return finish(null);
      if (st.li !== target) target.click();
      later(function () {
        var s2 = menuState(items());
        if (s2 && s2.order !== 'Descending') { s2.li.click(); return later(function () { finish(menuState(items())); }); }
        finish(s2);
      });
    })();
  }
  // a change made from the sort menu itself keeps the bar (and the stored copy) in step
  function watchSortMenu() {
    if (S.sortWatch) return;
    S.sortWatch = true;
    D.addEventListener('click', function (e) {
      if (S.sorting || !(e.target.closest && e.target.closest('#sort-popover li[role="menuitem"]'))) return;
      setTimeout(function () {
        var st = menuState(D.querySelectorAll('#sort-popover li[role="menuitem"]'));
        if (!st) return;
        if (st.k) storeSort(st.k, st.order);
        paintSortBar({ k: st.k, order: st.order });
      }, 90);
    }, true);
  }

  /* ---------- TV layout: the same quick sorts, driving Jellyfin's older sort dialog out of sight ---------- */
  function tvSortBtn() {
    var b = D.querySelectorAll('.page:not(.hide) .btnSort');
    for (var i = 0; i < b.length; i++) if (b[i].offsetParent) return b[i];
    return null;
  }
  function tvLib() { var m = /topParentId=([0-9a-f]+)/i.exec(location.hash); return m ? m[1] : ''; }
  function tvState(d) {
    var on = d.querySelector('.menuSortBy:checked'), o = d.querySelector('.menuSortOrder:checked'), k = null,
        t = on ? on.parentNode.textContent.trim() : '';
    for (var j = 0; j < SORTS.length; j++) if (t && SORTS[j].re.test(t)) k = SORTS[j].k;
    return { k: k, order: o ? o.value : 'Ascending' };
  }
  function tvKeep(st) {
    paintSortBar(st);
    try { localStorage.setItem('bf-tvsort:' + tvLib(), JSON.stringify(st)); } catch (x) {}
  }
  // k = quick sort (newest first; picking the active one flips it), null = flip;
  // mode 'keep' = only make sure it is k + newest first, 'read' = change nothing, just read the current sort
  function tvSort(k, mode) {
    var b = tvSortBtn();
    if (!b || S.sorting) return;
    S.sorting = true;
    H.classList.add('bf-sortauto');
    var fe = D.activeElement;
    b.click();
    var n = 0;
    var done = function () {
      setTimeout(function () {
        H.classList.remove('bf-sortauto'); S.sorting = false;
        // the closed dialog hands the focus to the sort button: give it back
        var to = fe && fe !== D.body && D.body.contains(fe) ? fe : (mode === 'read' ? D.querySelector('.page:not(.hide) .itemsContainer .card') : null);
        if (to && to.focus) to.focus();
      }, 320);
    };
    (function wait() {
      var d = D.querySelector('.dialog.opened');
      if (!d || !d.querySelector('.menuSortBy')) { if (++n < 40) return setTimeout(wait, 25); return done(); }
      var st = tvState(d), want = 'Descending', r = null, list = d.querySelectorAll('.menuSortBy'), def = null;
      for (var i = 0; i < SORTS.length; i++) if (SORTS[i].k === (k || st.k)) def = SORTS[i];
      for (var j = 0; def && j < list.length; j++) if (def.re.test(list[j].parentNode.textContent.trim())) r = list[j];
      if (!k || (r && r.checked && mode !== 'keep')) want = st.order === 'Descending' ? 'Ascending' : 'Descending';
      var o = d.querySelector('.menuSortOrder[value="' + want + '"]'), steps = [];
      if (mode !== 'read') {
        if (r && !r.checked) steps.push(r);
        if (o && !o.checked) steps.push(o);
      }
      // each change reloads the grid: wait for one load before the next so they cannot land in the wrong order
      var grid = function () { var g = D.querySelector('.page:not(.hide) .itemsContainer'); return g && g.firstElementChild; };
      (function step() {
        var el = steps.shift();
        if (!el) return finish();
        var before = grid(), t = 0;
        el.checked = true;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        (function loaded() {
          if ((grid() !== before && grid()) || (t += 50) > 2500 || !steps.length) return steps.length ? setTimeout(step, 60) : step();
          setTimeout(loaded, 50);
        })();
      })();
      function finish() {
        setTimeout(function () {
          tvKeep(tvState(d));
          // the dialog adds a history entry and closes when it is popped
          var hs = history.state, dl = hs && hs.usr && hs.usr.dialogs;
          if (dl && dl.length) history.back();
          done();
        }, 60);
      }
    })();
  }
  function ensureTvSortBar() {
    var tabs = D.querySelector('.skinHeader .headerTabs'), bar = D.getElementById('bf-sortbar'), id = tvLib();
    if (!tabs || !id || !route().lib) { if (bar && bar.parentNode === tabs) tabs.removeChild(bar); return; }
    if (!bar) bar = S.tvBar || (S.tvBar = makeSortBar(function (k) { tvSort(k); }));   // one bar for the session
    if (!S.tvChg) {
      S.tvChg = true;
      D.addEventListener('change', function (e) {
        var d = e.target.closest && e.target.closest('.dialog');
        if (S.sorting || !d || !e.target.classList.contains('menuSortBy') && !e.target.classList.contains('menuSortOrder')) return;
        tvKeep(tvState(d));
      }, true);
    }
    if (bar.parentNode !== tabs) tabs.appendChild(bar);
    // a tab without sorting (Genres…): the bar stays, greyed out, so the header does not move
    var off = !tvSortBtn();
    if (off !== Boolean(bar.__bfOff)) {
      if (off) bar.__bfSt = S.sortState;
      bar.__bfOff = off;
      barOff(bar, off);
      paintSortBar(off ? { k: null, order: (bar.__bfSt && bar.__bfSt.order) || 'Descending' } : (bar.__bfSt || { k: 'year', order: 'Descending' }));
    }
    if (off || bar.__bfLib === id) return;
    bar.__bfLib = id;
    var st = null;
    try { st = JSON.parse(localStorage.getItem('bf-tvsort:' + id)); } catch (x) {}
    paintSortBar(st || { k: 'year', order: 'Descending' });
    // Jellyfin can restore another sort than the last one seen here: read it back.
    // First visit on this TV: newest release first, like the desktop default
    setTimeout(function () { if (st) tvSort('', 'read'); else tvSort('year', 'keep'); }, 300);
  }

  /* ---------- Favoris: one pill bar (All · each library · Animes · random play) over our own grid ---------- */
  // Jellyfin's favourites page lists rows by item type and cannot filter by library: our grid replaces it
  var FAV = { k: 'all', req: 0, items: [] };
  function favGroups() {
    var v = S.views.filter(function (x) { return x.CollectionType === 'movies' || x.CollectionType === 'tvshows'; });
    var isAnime = function (x) { return /anim/i.test(x.Name); }, anime = v.filter(isAnime);
    var g = [{ k: 'all', label: T('all'), ids: [] }];
    v.filter(function (x) { return !isAnime(x); }).forEach(function (x) { g.push({ k: x.Id, label: x.Name, ids: [x.Id] }); });
    anime.forEach(function (x) { g.push({ k: x.Id, label: x.Name, ids: [x.Id] }); });
    return g;
  }
  function favTab() { return route().fav ? D.querySelector('#indexPage:not(.hide) #favoritesTab') : null; }
  function ensureFav(reload) {
    var tab = favTab();
    if (!tab) return;
    var box = tab.querySelector('#bf-fav');
    if (!box) {
      box = el('div', 'bf-fvbox');   // not "bf-fav": that is the billboard's heart button
      box.id = 'bf-fav';
      box.innerHTML = '<nav class="bf-fv-bar" role="group" aria-label="' + T('favs') + '">' + favGroups().map(function (g) {
        return '<button type="button" data-k="' + g.k + '">' + esc(g.label) + '</button>';
      }).join('') + '<button type="button" class="bf-fv-rnd" data-k="random" title="' + T('shuffle') + '" aria-label="' + T('shuffle') + '">' + ic('shuffle') + '</button></nav><div class="bf-fv-grid"></div>';
      box.addEventListener('click', function (e) {
        var act = e.target.closest && e.target.closest('.bf-fv-ov button');
        if (act) { e.preventDefault(); e.stopPropagation(); return favAction(act); }
        var b = e.target.closest && e.target.closest('.bf-fv-bar button');
        if (!b) return;
        var k = b.getAttribute('data-k');
        if (k === 'random') return favShuffle(b);
        FAV.k = k; loadFav();
      });
      tab.insertBefore(box, tab.firstChild);
      tab.classList.add('bf-fv-on');
      reload = true;
    }
    if (reload) loadFav();
  }
  function loadFav() {
    var box = D.getElementById('bf-fav');
    if (!box) return;
    var gs = favGroups(), g = gs.filter(function (x) { return x.k === FAV.k; })[0] || gs[0], req = ++FAV.req;
    box.querySelectorAll('.bf-fv-bar [data-k]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === g.k); });
    var q = { Filters: 'IsFavorite', Recursive: true, IncludeItemTypes: 'Movie,Series', SortBy: 'SortName', SortOrder: 'Ascending',
              Fields: 'PrimaryImageAspectRatio,ProductionYear', EnableUserData: true, ImageTypeLimit: 1, EnableImageTypes: 'Primary' };
    var calls = (g.ids.length ? g.ids : [null]).map(function (id) {
      var o = {}; for (var k in q) o[k] = q[k]; if (id) o.ParentId = id;
      return ApiClient.getItems(ApiClient.getCurrentUserId(), o).then(function (r) { return (r && r.Items) || []; });
    });
    Promise.all(calls).then(function (lists) {
      if (req !== FAV.req) return;
      var items = [].concat.apply([], lists).sort(function (a, b) { return String(a.SortName || a.Name).localeCompare(String(b.SortName || b.Name)); });
      FAV.items = items;
      box.querySelector('.bf-fv-grid').innerHTML = items.length ? items.map(function (it) {
        var tag = it.ImageTags && it.ImageTags.Primary;
        var src = tag ? ApiClient.getScaledImageUrl(it.Id, { type: 'Primary', maxWidth: 360, tag: tag, quality: 90 }) : '';
        var href = '#/details?id=' + it.Id + '&serverId=' + (it.ServerId || ''), ud = it.UserData || {};
        return '<div class="bf-fv-card" data-id="' + it.Id + '"><div class="bf-fv-img">' +
               '<a class="bf-fv-link" href="' + href + '" aria-label="' + esc(it.Name) + '">' + (src ? '<img alt="" loading="lazy" decoding="async" src="' + src + '">' : '') + '</a>' +
               '<div class="bf-fv-ov"><button type="button" class="bf-fv-play" data-a="play" aria-label="' + T('play') + '">' + ic('play') + '</button>' +
               '<span class="bf-fv-br"><button type="button" data-a="seen" class="' + (ud.Played ? 'on' : '') + '" aria-label="' + T('seen') + '">' + ic('check') + '</button>' +
               '<button type="button" data-a="fav" class="' + (ud.IsFavorite !== false ? 'on' : '') + '" aria-label="' + T('fav') + '">' + ic('heart') + '</button></span></div></div>' +
               '<a class="bf-fv-t" href="' + href + '"><b>' + esc(it.Name) + '</b><small>' + (it.ProductionYear || '') + '</small></a></div>';
      }).join('') : '<p class="bf-fv-empty">' + T('noFavs') + '</p>';
    });
  }
  // play / seen / favourite on a favourites card
  function favAction(btn) {
    var card = btn.closest('.bf-fv-card'), id = card && card.getAttribute('data-id'), uid = ApiClient.getCurrentUserId();
    var it = FAV.items.filter(function (x) { return x.Id === id; })[0];
    if (!it) return;
    var ud = it.UserData || (it.UserData = {}), a = btn.getAttribute('data-a');
    if (a === 'play') return playNow([id], ud.PlaybackPositionTicks || 0);
    if (a === 'seen') (ud.Played ? ApiClient.markUnplayed(uid, id) : ApiClient.markPlayed(uid, id, new Date())).then(function (r) {
      it.UserData = r || ud; btn.classList.toggle('on', !!it.UserData.Played);
    });
    if (a === 'fav') ApiClient.updateFavoriteStatus(uid, id, ud.IsFavorite === false).then(function (r) {
      it.UserData = r || ud; btn.classList.toggle('on', !!it.UserData.IsFavorite);   // the card leaves the list on the next visit
    });
  }
  // sends a "play now" command to this very player (works the same in the browser and the desktop app)
  function playNow(ids, startTicks) {
    return ApiClient.getSessions({ deviceId: ApiClient.deviceId() }).then(function (list) {
      var me = (list || [])[0];
      if (!me) throw new Error('no session');
      var q = { playCommand: 'PlayNow', itemIds: ids.slice(0, 100).join(',') };
      if (startTicks) q.startPositionTicks = startTicks;
      return ApiClient.ajax({ type: 'POST', url: ApiClient.getUrl('Sessions/' + me.Id + '/Playing', q) });
    });
  }
  // random play: the shown favourites, shuffled, sent to this player as a "play now" command
  function favShuffle(btn) {
    var ids = FAV.items.map(function (it) { return it.Id; });
    if (!ids.length || btn.disabled) return;
    for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    btn.disabled = true;
    playNow(ids).then(function () { btn.disabled = false; }, function () { btn.disabled = false; });
  }

  /* ---------- route sync ---------- */
  /* Home on screen or not. Jellyfin changes the address first and the page up to some hundred ms later; it also builds
     Home anew on each visit. Following the address alone showed the billboard behind a library, or Home's rows without
     it; and rows placed at the next check (120 ms, up to a second on a busy page) first appeared over it. So this runs
     with each change of the page, before it is painted */
  function homeSync() {
    var r = route(), i = D.querySelector('#indexPage:not(.hide)'), o = D.querySelector('.page:not(.hide):not(#indexPage)');
    if (location.hash !== S.hsHash) { S.hsHash = location.hash; S.hsT = Date.now(); }
    var late = Date.now() - S.hsT > 1500, on = r.home ? !!i || !o || late : !!i && !o && !r.fav && r.chrome && !late;
    if (H.classList.contains('bf-home') !== on) H.classList.toggle('bf-home', on);
    if (H.classList.contains('bf-tvlib') !== !!r.lib) H.classList.toggle('bf-tvlib', !!r.lib);
    if (r.home && i) tagHome();
    if (!r.home && on) { clearTimeout(S.hsLate); S.hsLate = setTimeout(homeSync, 1600); }
  }
  function sync() {
    var r = route();
    noteRoute();
    // the header (and its avatar) can render after the last change the page observer saw: retry the clock
    ensureClock(); setTimeout(ensureClock, 800); setTimeout(ensureClock, 2500);
    [0, 1500, 4000].forEach(function (t) { setTimeout(tvUser, t); });
    H.classList.toggle('bf-chrome', r.chrome);
    homeSync();
    if (r.home && !HW.done) homeWaitStart();
    H.classList.toggle('bf-playing', playing());
    // capsule
    D.querySelectorAll('#bf-cap .bf-tab').forEach(function (a) {
      var k = a.getAttribute('data-k');
      a.classList.toggle('on', (k === 'home' && r.home) || (k === 'fav' && r.fav) || (k === 'box' && !!r.lib && r.lib === a.getAttribute('data-lib')) || (k === 'search' && r.search) || (k === 'req' && r.req));
    });
    // rail
    var act = -1;
    S.rail.forEach(function (it, i) {
      if ((it.k === 'home' && r.home) || (it.k === 'search' && r.search) || (it.k === 'req' && r.req) || (it.k === 'dash' && r.dash) ||
          (it.k === 'settings' && r.settings) || (r.lib && it.k === 'lib:' + r.lib)) act = i;
    });
    if (act >= 0) { S.active = act; S.anchor = act; }
    else if (!r.lib) S.active = -1;
    // anything else that names an item (details, folders, seasons…): find its library
    var did = r.hash.match(/[?&](?:id|parentId)=([0-9a-f]{32})/i);
    if (act < 0 && did) detailLibrary(did[1]);
    else if (act < 0 && !r.lib) S.rail.forEach(function (it, i) { if (it.k === 'home') S.anchor = i; });   // favourites, profile…: settle on Home
    S.lastHash = r.hash;
    paintRail();
    closePanel();
    S.fadeV = null; onScroll();
    if (r.home) { ensureHero(); decorateLatest(); setTimeout(ensureHero, 600); setTimeout(ensureHero, 1600); }
    // library tab row + quick sorts: the view menu can render after the last DOM change we see
    if (r.lib) { libChrome(); setTimeout(libChrome, 400); setTimeout(libChrome, 1500); }
    if (r.fav) { ensureFav(true); setTimeout(ensureFav, 400); setTimeout(ensureFav, 1500); }
  }
  function libChrome() { trimViews(); if (H.classList.contains('bf-tv')) ensureTvSortBar(); else ensureSortBar(); hidePlayAll(); }
  // no "Play all" in the library top bar (found by its icon, whatever the language)
  function hidePlayAll() {
    var ic = D.querySelector('header.MuiAppBar-root .MuiToolbar-root + .MuiToolbar-root button svg[data-testid="PlayArrowIcon"]'), b = ic && ic.closest('button');
    if (b && b.style.display !== 'none') b.style.display = 'none';
  }

  /* ---------- phone: the library's secondary tools (shuffle, filters, A-Z, view, pages) fold into a "more" button.
     Our own one-line sheet: each button presses Jellyfin's (kept in place, out of sight, so its menus still open) ---------- */
  var MORE = [['shuffle', 'ShuffleIcon', 'shuffle'], ['filter', 'FilterAltIcon', 'filters'], ['az', 'SortByAlphaIcon', 'sortBy'],
              ['grid', 'view', 'view'], ['prev', 'NavigateBeforeIcon', 'prevPage'], ['next', 'NavigateNextIcon', 'nextPage']];
  function moreTarget(id) {
    var tb = D.querySelector('header.MuiAppBar-root > .MuiToolbar-root + .MuiToolbar-root');
    if (!tb) return null;
    if (id === 'view') {   // the view button's icon changes with the view: it is the one after A-Z
      var az = tb.querySelector('svg[data-testid="SortByAlphaIcon"]'), n = az && az.closest('button');
      return n ? n.nextElementSibling : null;
    }
    var ic2 = tb.querySelector('svg[data-testid="' + id + '"]');
    return ic2 ? ic2.closest('button') : null;
  }
  // the bottom bar has two pages, swiped: [tabs · Date · Récents · ↓] and [shuffle, filters, A-Z, view · ‹ n ›].
  // S.p1x = the end of page 1 (after Jellyfin's tabs list: our sort bar), S.pg2 = page 2 (tools + pages)
  function moreQ(sel) { return (S.p1x && S.p1x.querySelector(sel)) || (S.pg2 && S.pg2.querySelector(sel)); }
  function paintMore() {
    if (!S.p1x) return;
    // every button keeps its place on every view; one Jellyfin does not offer here is greyed out
    MORE.forEach(function (m) {
      var t = moreTarget(m[1]), b = moreQ('[data-m="' + m[0] + '"]'), off = !t || !!t.disabled;
      if (b.disabled !== off) b.disabled = off;
    });
    var chip = D.querySelector('header.MuiAppBar-root .MuiChip-label');
    // only write when it changed: a write is a DOM mutation, which would wake the page observer again
    var n = S.pg2.querySelector('.bf-sh-n'), t = chip ? chip.textContent.replace(/\s+(de|of)\s+/i, '/') : '';
    if (n.textContent !== t) n.textContent = t;
  }
  function morePress(e) {
    var x = e.target.closest && e.target.closest('button[data-m]');
    if (!x) return;
    var m = MORE.filter(function (y) { return y[0] === x.getAttribute('data-m'); })[0], t = m && moreTarget(m[1]);
    if (!t || t.disabled) return;
    // its menu opens at the bottom, next to the bar (CSS), not up under the hidden header button
    S.moreProxy = true; t.click(); S.moreProxy = false;
    if (m[0] === 'prev' || m[0] === 'next') setTimeout(paintMore, 500);   // keeps the page count up to date
  }
  function moreBtn(m) { return '<button type="button" data-m="' + m[0] + '" aria-label="' + esc(T(m[2])) + '" title="' + esc(T(m[2])) + '">' + ic(m[0]) + '</button>'; }
  function ensureMore() {
    var paper = D.querySelector('#library-view-menu .MuiPaper-root');
    if (!S.p1x) {
      var by = function (k) { return MORE.filter(function (m) { return m[0] === k; })[0]; };
      S.p1x = el('div', 'bf-p1x');
      S.pg2 = el('div', 'bf-pg2', '<div class="bf-tools">' + ['shuffle', 'filter', 'az', 'grid'].map(function (k) { return moreBtn(by(k)); }).join('') + '</div>' +
        '<div class="bf-pager">' + moreBtn(by('prev')) + '<span class="bf-sh-n"></span>' + moreBtn(by('next')) + '</div>');
      S.pg2.setAttribute('role', 'toolbar'); S.pg2.setAttribute('aria-label', T('options'));
      [S.p1x, S.pg2].forEach(function (x) { x.addEventListener('click', morePress); });
    }
    if (!(paper && route().lib)) return;
    // library pages: one row under the top bar = Jellyfin's tabs, our quick sorts, the tools and the pages
    // (React keeps re-rendering the list: put our pieces back after it, in this order)
    var list = paper.querySelector(':scope > .MuiList-root');
    if (list && list.nextElementSibling !== S.p1x) paper.insertBefore(S.p1x, list.nextSibling);
    var sb = D.getElementById('bf-sortbar');
    if (sb && sb.parentNode !== S.p1x) S.p1x.insertBefore(sb, S.p1x.firstChild);
    if (S.pg2.parentNode !== paper || S.pg2.nextElementSibling) paper.appendChild(S.pg2);
    if (!paper.__bfFade) { paper.__bfFade = true; paper.addEventListener('scroll', function () { fadeOne(paper); }, { passive: true }); }
    fadeOne(paper);
    paintMore();
  }

  /* ---------- phone navigation (option A of the 30/11 mock-ups) ----------
     One bar at thumb height with every destination: Accueil · each library · Favoris · Collections · Recherche.
     As on the desktop rail, the icons step back in opacity from the page you are on (1 · .6 · .42 · .3), and only
     that page shows its name. A finger laid on the bar takes over: the steps follow it, its name shows above it,
     lifting opens it (a plain tap opens at once); sliding up off the bar cancels. Never hidden, except while a
     video plays and while the keyboard is up. */
  var PN_STEP = 4;   // data-d 0..3
  function pnavItems() {
    var it = [{ k: 'home', label: T('home'), href: '#/home', icon: 'home' }], box = null;
    S.views.forEach(function (v) {
      if (v.CollectionType === 'boxsets') { box = box || v; return; }
      if (v.CollectionType === 'playlists' || v.CollectionType === 'livetv') return;
      it.push({ k: 'lib:' + v.Id, label: v.Name, href: libHref(v), icon: libIcon(v) });
    });
    it.push({ k: 'fav', label: T('favs'), href: '#/home?tab=1', icon: 'heart' });
    if (box) it.push({ k: 'lib:' + box.Id, label: box.Name, href: libHref(box), icon: 'box' });
    if (CFG.req && !(hid('top') && hid('side'))) it.push({ k: 'req', label: T('reqS'), href: REQ, icon: 'req' });
    it.push({ k: 'search', label: T('search'), href: '#/search', icon: 'search' });
    return it;
    // the phone has one bar: the page goes when both bars of the computer hide it
    function hid(b) { return (CFG[b] || []).some(function (o) { return o.id === 'req' && o.on === false; }); }
  }
  function ensurePnav() {
    var nav = S.pn && S.pn.nav, items = pnavItems(), sig = items.map(function (x) { return x.k + x.label; }).join('|');
    if (!nav) {
      nav = el('nav', 'bf-pnav'); nav.id = 'bf-pnav'; nav.setAttribute('aria-label', T('nav'));
      var tip = el('span', 'bf-pn-tip'); tip.setAttribute('aria-hidden', 'true');
      S.pn = { nav: nav, tip: tip, items: [], cur: -1, touch: -1, sig: '' };
      pnavTouch(nav);
    }
    if (S.pn.sig !== sig) {
      S.pn.sig = sig; S.pn.items = items;
      nav.innerHTML = items.map(function (x, i) {
        return '<a class="bf-pn-s" href="' + x.href + '" data-i="' + i + '" aria-label="' + esc(x.label) + '">' + ic(x.icon) + '<b>' + esc(x.label) + '</b></a>';
      }).join('');
      nav.appendChild(S.pn.tip);
      nav.style.setProperty('--bf-pn-n', items.length);
    }
    if (nav.parentNode !== D.body) D.body.appendChild(nav);
    pnavSync();
  }
  // which slot is the page you are on (a details page: the library it belongs to, found once per item)
  function pnavSync() {
    if (!S.pn) return;
    var r = route(), cur = -1, items = S.pn.items;
    items.forEach(function (x, i) {
      if ((x.k === 'home' && r.home) || (x.k === 'fav' && r.fav) || (x.k === 'search' && r.search) || (x.k === 'req' && r.req) || (r.lib && x.k === 'lib:' + r.lib)) cur = i;
    });
    var did = cur < 0 && r.hash.match(/[?&](?:id|parentId)=([0-9a-f]{32})/i);
    if (did && ApiClient.getAncestorItems) {
      var id = did[1];
      S.anc = S.anc || {};
      if (S.pn.ancFor !== id) {
        S.pn.ancFor = id; S.pn.ancCur = -1;
        (S.anc[id] = S.anc[id] || ApiClient.getAncestorItems(id, ApiClient.getCurrentUserId())).then(function (list) {
          if (S.pn.ancFor !== id) return;
          var ids = list.map(function (x) { return 'lib:' + x.Id; });
          S.pn.items.forEach(function (x, i) { if (ids.indexOf(x.k) >= 0) S.pn.ancCur = i; });
          pnavPaint();
        }, function () {});
      }
      cur = S.pn.ancCur;
    } else S.pn.ancFor = null;
    S.pn.cur = cur;
    pnavPaint();
  }
  function pnavPaint() {
    var pn = S.pn, home = 0;
    pn.items.forEach(function (x, i) { if (x.k === 'home') home = i; });
    var cur = pn.cur >= 0 ? pn.cur : (pn.ancCur >= 0 && pn.ancFor ? pn.ancCur : -1);
    var center = pn.touch >= 0 ? pn.touch : (cur >= 0 ? cur : home);
    [].forEach.call(pn.nav.querySelectorAll('.bf-pn-s'), function (a, i) {
      var d = String(Math.min(PN_STEP - 1, Math.abs(i - center)));
      if (a.getAttribute('data-d') !== d) a.setAttribute('data-d', d);
      a.classList.toggle('on', i === cur);
      if (i === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    pn.nav.classList.toggle('bf-pn-touch', pn.touch >= 0);
  }
  function pnavTouch(nav) {
    var pn = function () { return S.pn; }, live = false, moved = false, startY = 0, id = null;
    function slotAt(x) {
      var r = nav.getBoundingClientRect(), n = S.pn.items.length;
      return Math.max(0, Math.min(n - 1, Math.floor((x - r.left) / (r.width / n))));
    }
    function show(i) {
      var p = pn(), a = nav.querySelector('.bf-pn-s[data-i="' + i + '"]');
      if (p.touch !== i) {
        p.touch = i;
        if (moved && navigator.vibrate) { try { navigator.vibrate(6); } catch (x) {} }
        p.tip.textContent = p.items[i].label;
        // above the finger, kept inside the bar's width at both ends
        if (a) {
          var w = p.tip.offsetWidth, nw = nav.clientWidth, cx = a.offsetLeft + a.offsetWidth / 2;
          p.tip.style.left = Math.round(Math.max(w / 2 + 2, Math.min(nw - w / 2 - 2, cx))) + 'px';
        }
        pnavPaint();
      }
    }
    function end(go) {
      var p = pn(), i = p.touch;
      live = false; p.touch = -1; pnavPaint();
      if (go && i >= 0) {
        var h = p.items[i].href;
        if (p.items[i].k === 'req' && window.__bfRqHome) window.__bfRqHome();
        if (location.hash === h) window.scrollTo({ top: 0, behavior: 'smooth' });   // the page you are on: back to its top
        else location.hash = h;
      }
    }
    nav.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      live = true; moved = false; startY = e.clientY; id = e.pointerId;
      try { nav.setPointerCapture(id); } catch (x) {}
      show(slotAt(e.clientX));
    });
    nav.addEventListener('pointermove', function (e) {
      if (!live || e.pointerId !== id) return;
      // up and off the bar: cancelled (the steps go back to the page you are on)
      if (startY - e.clientY > 64) { end(false); return; }
      var i = slotAt(e.clientX);
      if (i !== pn().touch) { moved = true; show(i); }
    });
    nav.addEventListener('pointerup', function (e) { if (live && e.pointerId === id) end(true); });
    nav.addEventListener('pointercancel', function () { if (live) end(false); });
    // the links stay real links (keyboard, screen readers); a pointer has already done the job
    nav.addEventListener('click', function (e) { if (e.detail > 0) e.preventDefault(); });
    nav.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* ---------- phone top bar: the page's name (the logo on Accueil), Cast, the avatar. The menu button and the
     search button go (the bar below has them); SyncPlay moves into the avatar's menu (its own button stays,
     invisible, where the avatar is, so its menu opens from there) ---------- */
  function phoneTop(r) {
    var bar = D.querySelector('header.MuiAppBar-root > .MuiToolbar-root');
    if (!bar) return;
    bar.querySelectorAll('svg[data-testid="MenuIcon"], svg[data-testid="SearchIcon"], svg[data-testid="GroupsIcon"]').forEach(function (s) {
      var b = s.closest('button, a');   // Search is a link
      if (!b) return;
      var c = s.getAttribute('data-testid') === 'GroupsIcon' ? 'bf-sp' : 'bf-gone';
      if (!b.classList.contains(c)) b.classList.add(c);
    });
    var t = r.home ? '' : (r.lib ? libName(r.lib) : '');
    phoneTitle(t, r.home);
    var menu = D.querySelector('#app-user-menu .MuiList-root'), sp = bar.querySelector('button.bf-sp');
    if (menu && sp && !menu.querySelector('.bf-sp-item')) {
      var model = menu.querySelector('li:last-child');
      if (model) {
        var li = model.cloneNode(true);
        li.classList.add('bf-sp-item');
        var tx = li.querySelector('.MuiListItemText-primary') || li.querySelector('.MuiListItemText-root') || li;
        tx.textContent = 'SyncPlay';
        var svg = li.querySelector('svg');
        if (svg) svg.outerHTML = ic('groups');
        li.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var bd = D.querySelector('#app-user-menu .MuiBackdrop-root');
          if (bd) bd.click();
          setTimeout(function () { sp.click(); }, 120);
        });
        var set = menu.querySelector('a[href*="mypreferencesmenu"]');
        menu.insertBefore(li, set ? set.closest('li') || set : model);
      }
    }
  }


  /* ---------- phone: same library tabs / quick sorts / Favoris as the desktop (no rail, no billboard) ---------- */
  // phone: a strip that scrolls sideways (libraries dock, Favoris filters) fades on the right while more is hidden there
  function fadeOne(n) { n.classList.toggle('bf-ovf', n.scrollLeft + n.clientWidth < n.scrollWidth - 2); }
  function edgeFade() {
    D.querySelectorAll('.bf-libs, .bf-fv-bar').forEach(function (n) {
      if (!n.__bfFade) { n.__bfFade = true; n.addEventListener('scroll', function () { fadeOne(n); }, { passive: true }); }
      fadeOne(n);
    });
  }
  // TV detail pages: Jellyfin's TV layout leaves the backdrop empty; the theme shows it as on the desktop
  // (the item's backdrop, else its series'); none at all (a person): the empty band goes
  function tvBackdrop() {
    if (!H.classList.contains('bf-tv')) return;
    var pg = D.querySelector('#itemDetailPage:not(.hide)'), bd = pg && pg.querySelector('.itemBackdrop');
    var id = (location.hash.match(/[?&]id=([0-9a-f]{32})/i) || [])[1];
    if (!bd || !id || bd.__bfId === id) return;
    bd.__bfId = id;
    bd.classList.remove('bf-tvnone');
    var img = bd.querySelector('.bf-tvbd');
    if (!img) { img = el('div', 'bf-tvbd'); img.setAttribute('aria-hidden', 'true'); bd.appendChild(img); }
    img.style.backgroundImage = '';
    ApiClient.getItem(ApiClient.getCurrentUserId(), id).then(function (it) {
      if (bd.__bfId !== id || !it) return;
      var src = null, bt = it.BackdropImageTags || [], pt = it.ParentBackdropImageTags || [];
      if (bt.length) src = ApiClient.getScaledImageUrl(it.Id, { type: 'Backdrop', maxWidth: 1920, tag: bt[0] });
      else if (it.ParentBackdropItemId && pt.length) src = ApiClient.getScaledImageUrl(it.ParentBackdropItemId, { type: 'Backdrop', maxWidth: 1920, tag: pt[0] });
      if (src) img.style.backgroundImage = 'url("' + src + '")';
      else bd.classList.add('bf-tvnone');
    }, function () {});
  }
  // phone, library pages: the top bar only has the menu button and the tools: the library's name next to the menu
  function libName(id) {
    for (var i = 0; i < S.views.length; i++) if (S.views[i].Id === id) return S.views[i].Name;
    return '';
  }
  function phoneTitle(t, logo) {
    var bar = D.querySelector('header.MuiAppBar-root .MuiToolbar-root'), n = D.getElementById('bf-ptitle');
    if (!t && !logo) { if (n && n.parentNode) n.parentNode.removeChild(n); return; }
    if (!bar) return;
    if (!n) { n = el('span', 'bf-ptitle'); n.id = 'bf-ptitle'; }
    if (n.parentNode !== bar) bar.appendChild(n);
    n.classList.toggle('bf-pt-logo', !!logo);
    var txt = logo ? '' : t;
    if (n.textContent !== txt) n.textContent = txt;
    // after Jellyfin's back arrow when it shows one (the menu button is gone)
    var mb = [].filter.call(bar.querySelectorAll(':scope > button'), function (b) { return !b.classList.contains('bf-gone') && b.offsetWidth; })[0], br = bar.getBoundingClientRect();
    var lx = mb ? Math.round(mb.getBoundingClientRect().right - br.left + 4) + 'px' : '';
    if (n.style.left !== lx) n.style.left = lx;
  }
  function phoneBoot(api) {
    var vkey = 'bf-views:' + api.getCurrentUserId();
    try { S.views = JSON.parse(localStorage.getItem(vkey)) || []; } catch (x) { S.views = []; }
    api.getUserViews({}, api.getCurrentUserId()).then(function (r) {
      S.views = ((r && r.Items) || []).map(function (x) { return { Id: x.Id, Name: x.Name, CollectionType: x.CollectionType }; });
      try { localStorage.setItem(vkey, JSON.stringify(S.views)); } catch (x) {}
      run();
    }, function () {});
    function run() {
      var pl = playing();
      H.classList.toggle('bf-playing', pl);
      if (pl) return;
      cssGuard();
      bfLite();
      cvSize();
      var r = route();
      var dp = D.querySelector('#itemDetailPage:not(.hide)'), bd = dp && dp.querySelector('.itemBackdrop');
      if (dp) dp.classList.toggle('bf-nobd', !!bd && !/url\(/.test(bd.getAttribute('style') || ''));
      // phone widths only: on a tablet (mobile layout, 960 px and up) Jellyfin's own toolbar stays
      var phone = innerWidth < 960;
      H.classList.toggle('bf-plib', !!r.lib && phone);
      H.classList.toggle('bf-pmob', phone);
      libRows();
      tagHome();
      if (r.lib) { trimViews(); hidePlayAll(); }
      if (r.lib && phone) ensureSortBar();
      if (phone && r.lib) ensureMore();
      if (phone && r.chrome && S.views.length) ensurePnav(); else if (S.pn) S.pn.nav.remove();
      H.classList.toggle('bf-pnav-on', phone && r.chrome && !!S.pn && !!S.pn.nav.parentNode);
      if (r.fav && S.views.length) ensureFav();
      if (r.home) { ensureMHero(api); decorateLatest(false); }
      if (phone) { edgeFade(); phoneTop(r); }
      else phoneTitle('');
    }
    bfWatch(run, { always: true, now: function () { if (D.getElementById('library-view-menu')) trimViews(); } });
    window.addEventListener('hashchange', function () {
      setTimeout(function () { if (route().fav && S.views.length) ensureFav(true); run(); }, 60);
    });
    run();
  }

  function mobileStart(api) {
    if (S.mobOn) return;
    S.mobOn = true;
    // the keyboard is up (search field…): the bottom bar steps aside, it would sit on the keyboard
    D.addEventListener('focusin', function (e) { if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !/^(checkbox|radio|button|range)$/.test(e.target.type)) H.classList.add('bf-kbd'); });
    D.addEventListener('focusout', function () { setTimeout(function () { var a = D.activeElement; if (!a || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) H.classList.remove('bf-kbd'); }, 50); });
    // a "scrolled" flag, so the top bar gets a solid backing once content passes under it
    var tk = 0;
    window.addEventListener('scroll', function () {
      if (tk) return;
      tk = requestAnimationFrame(function () { tk = 0; H.classList.toggle('bf-scrolled', window.scrollY > 24); });
    }, { passive: true });
    phoneBoot(api);
  }

  /* ---------- phone billboard: the first Continue Watching item, else Next Up, else a random title ---------- */
  function mheroImg(it, w) {
    // a backdrop first (a poster carries its own title art, which would clash with ours), the poster as fallback
    var o = { maxWidth: w, quality: 85 };
    if (it.BackdropImageTags && it.BackdropImageTags.length) { o.type = 'Backdrop'; o.tag = it.BackdropImageTags[0]; return ApiClient.getImageUrl(it.Id, o); }
    if (it.ParentBackdropItemId && it.ParentBackdropImageTags && it.ParentBackdropImageTags.length) { o.type = 'Backdrop'; o.tag = it.ParentBackdropImageTags[0]; return ApiClient.getImageUrl(it.ParentBackdropItemId, o); }
    if (it.Type === 'Episode' && it.SeriesId && it.SeriesPrimaryImageTag) { o.type = 'Primary'; o.tag = it.SeriesPrimaryImageTag; return ApiClient.getImageUrl(it.SeriesId, o); }
    if (it.ImageTags && it.ImageTags.Primary) { o.type = 'Primary'; o.tag = it.ImageTags.Primary; return ApiClient.getImageUrl(it.Id, o); }
    return '';
  }
  function paintMHero(box, it, kick) {
    var ud = it.UserData || {}, resume = ud.PlaybackPositionTicks > 0, ep = it.Type === 'Episode';
    var title = ep ? (it.SeriesName || it.Name) : it.Name, m = [];
    if (ep) m.push('S' + (it.ParentIndexNumber || 0) + ' · E' + (it.IndexNumber || 0) + ' — ' + esc(it.Name));
    if (it.ProductionYear) m.push(it.ProductionYear);
    if (it.RunTimeTicks) m.push(Math.round(it.RunTimeTicks / 6e8) + ' min');
    var url = mheroImg(it, Math.min(1080, Math.round(innerWidth * (window.devicePixelRatio || 1))));
    box.innerHTML = '<div class="bf-mh-img"' + (url ? ' style="background-image:url(&quot;' + esc(url) + '&quot;)"' : '') + '></div>' +
      '<div class="bf-mh-in"><p class="bf-mh-k">' + esc(kick) + '</p><h2 class="bf-mh-t">' + esc(title) + '</h2>' +
      '<p class="bf-mh-m">' + m.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</p>' +
      (resume && it.RunTimeTicks ? '<div class="bf-mh-p"><i style="width:' + Math.min(100, ud.PlayedPercentage || 0) + '%"></i></div>' : '') +
      '<div class="bf-mh-a"><button type="button" class="bf-mh-play">' + ic('play') + '<span>' + (resume ? T('resume') : T('play')) + '</span></button>' +
      '<a class="bf-mh-det" href="#/details?id=' + it.Id + '&serverId=' + (it.ServerId || '') + '">' + T('details') + '</a></div></div>';
    // a tap on the picture (not on a button) opens the title
    box.onclick = function (e) {
      if (e.target.closest && e.target.closest('button, a')) return;
      location.hash = '#/details?id=' + it.Id + '&serverId=' + (it.ServerId || '');
    };
    box.querySelector('.bf-mh-play').addEventListener('click', function () {
      // play on this device; if that is refused, the detail page has Jellyfin's own play button
      playNow([it.Id], resume ? ud.PlaybackPositionTicks : 0).catch(function () { location.hash = '#/details?id=' + it.Id + '&serverId=' + (it.ServerId || ''); });
    });
    box.classList.add('on');
  }
  // one pick per app session (kept in memory: it changes only when the app is restarted), chosen like the
  // desktop billboard: first Continue Watching item, else Next Up, else the random title the desktop keeps
  // for this device (bf-hero:<user>), so switching layouts shows the same title
  function ensureMHero(api) {
    var t = D.querySelector('#indexPage:not(.hide) #homeTab');
    if (!t || CFG.hero === false) return;
    var box = S.mhBox || (S.mhBox = el('section', 'bf-mhero'));
    box.id = 'bf-mhero';
    if (box.parentNode !== t) t.insertBefore(box, t.firstChild);
    if (S.mhPick) { if (!box.classList.contains('on')) paintMHero(box, S.mhPick[0], S.mhPick[1]); return; }
    if (S.mhReq) return;
    S.mhReq = true;
    var uid = api.getCurrentUserId(), F = 'Overview,ProductionYear,RunTimeTicks,PrimaryImageAspectRatio', key = 'bf-hero:' + uid;
    (FEAT ? Promise.resolve(null) : api.getResumableItems(uid, { Limit: 1, MediaTypes: 'Video', Fields: F })).then(function (r) {
      var it = r && r.Items && r.Items[0];
      if (it) return [it, T('continueW')];
      return (FEAT ? Promise.resolve(null) : api.getNextUpEpisodes({ UserId: uid, Limit: 1, Fields: F })).then(function (n) {
        var x = n && n.Items && n.Items[0];
        if (x) return [x, T('nextUp')];
        // the random title lasts one app session (sessionStorage dies with the app, it survives the
        // reload of a layout switch): the one this session already shows (here or on the desktop billboard),
        // else a new draw at every launch
        var sid = null;
        try { sid = FEAT === 'latest' ? null : sessionStorage.getItem('bf-mh'); } catch (e) {}
        if (sid) return api.getItem(uid, sid).then(function (it2) { return [it2, T('discover')]; }, function () { return null; });
        return api.getItems(uid, { SortBy: FEAT === 'latest' ? 'DateCreated' : 'Random', SortOrder: FEAT === 'latest' ? 'Descending' : 'Ascending', IncludeItemTypes: 'Movie,Series', Recursive: true, ImageTypes: 'Backdrop', Limit: 1, Fields: F }).then(function (q) {
          var it3 = q && q.Items && q.Items[0];
          if (!it3) return null;
          if (FEAT === 'latest') return [it3, T('latest')];
          try { sessionStorage.setItem('bf-mh', it3.Id); } catch (e) {}
          try {   // the desktop billboard of this device will show the same one
            var u = ApiClient.getImageUrl(it3.Id, { type: 'Backdrop', index: 0, tag: it3.BackdropImageTags[0], maxWidth: 2560, quality: 80 });
            localStorage.setItem(key, JSON.stringify({ url: u, kick: T('discover'), rnd: 1, it: it3 }));
          } catch (e) {}
          return [it3, T('discover')];
        });
      });
    }).then(function (p) { S.mhReq = false; if (p) { S.mhPick = p; paintMHero(box, p[0], p[1]); } }, function () { S.mhReq = false; });
  }

  /* ---------- boot ---------- */
  function boot() {
    var api = window.ApiClient;
    if (!api || !api.getCurrentUserId || !api.getCurrentUserId()) return setTimeout(boot, 400);
    guardSoon();
    if (H.classList.contains('layout-desktop') && innerWidth < 600) return narrowAlias();   // small desktop window: phone theme
    // desktop layout only: phones / TV keep Jellyfin's own navigation (the rail would render unstyled there)
    if (!H.classList.contains('layout-desktop')) {
      if (!/layout-/.test(H.className)) return setTimeout(boot, 400);
      if (H.classList.contains('layout-mobile')) mobileStart(api);
      return;
    }
    // wait for the theme CSS so nothing flashes unstyled (gives up after ~6 s)
    if (!getComputedStyle(H).getPropertyValue('--bf-k').trim() && (boot.n = (boot.n || 0) + 1) < 30) return setTimeout(boot, 200);
    // libraries are cached per user: the rail and panel are built at once, the server answer
    // refreshes the cache (a renamed / added library shows from the next page load)
    var vkey = 'bf-views:' + api.getCurrentUserId(), cached = null;
    try { cached = JSON.parse(localStorage.getItem(vkey)); } catch (x) {}
    var fresh = Promise.all([api.getCurrentUser(), api.getUserViews({}, api.getCurrentUserId())]).then(function (res) {
      var v = ((res[1] && res[1].Items) || []).map(function (x) { return { Id: x.Id, Name: x.Name, CollectionType: x.CollectionType }; });
      try { localStorage.setItem(vkey, JSON.stringify(v)); } catch (x) {}
      return [res[0], v];
    });
    var ready = cached && cached.length ? Promise.all([api.getCurrentUser(), cached]) : fresh;
    ready.then(function (res) {
      S.user = res[0]; S.views = res[1] || [];
      buildTop(); buildRail(); buildPanel(); buildHero(); cachedHero();
      H.classList.add('bf-js');
      D.addEventListener('mouseover', onOver, { passive: true });
      D.addEventListener('focusin', onOver);   // remote / keyboard: the focused card drives the billboard
      window.addEventListener('scroll', onScroll, { passive: true });
      var rz = 0;
      window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { S.peek = 0; measurePeek(); fitHero(); onScroll(); markScroll(); }, 150); });
      // hashchange and popstate both fire on a hash navigation: one sync
      var queueSync = function () { clearTimeout(S.syncT); S.syncT = setTimeout(sync, 50); };
      window.addEventListener('hashchange', function () { homeSync(); queueSync(); });
      ['viewbeforeshow', 'viewshow', 'viewhide'].forEach(function (n) { D.addEventListener(n, homeSync); });
      homeSync();
      window.addEventListener('popstate', queueSync);
      sync();
      // home sections render after the route: watch once for the first card
      // (the tab row is sorted right away: CSS keeps unsorted tabs hidden; the rest is batched)
      bfWatch(function () {
        var pl = playing();
        H.classList.toggle('bf-playing', pl);
        if (pl) return;   // nothing of ours to do while a video plays (the OSD changes constantly)
        cssGuard();
        bfLite();
        cvSize();
        selTicks();
        pageNum();
        // desktop app: drop the top-bar back arrow whatever its language
        // (and its drawer button, shown in a narrow window: the rail's Menu does that job)
        D.querySelectorAll('header svg[data-testid="ArrowBackIcon"], header.MuiAppBar-root > .MuiToolbar-root:first-child svg[data-testid="MenuIcon"]').forEach(function (s) { var b = s.closest('button'); if (b) b.style.display = 'none'; });
        if (location.hash !== S.lastHash) sync();   // route changed without a hashchange event
        homeSync();
        libRows();
        tagHome();
        tvBackdrop();
        trimViews();
        ensureClock();
        tvUser();
        if (H.classList.contains('bf-tv')) ensureTvSortBar(); else ensureSortBar();
        if (S.lastHash && route().lib) hidePlayAll();
        autoplay();
        if (route().home) { ensureHero(); decorateLatest(); markScroll(); }
      }, { always: true, now: function () { if (playing()) return; homeSync(); if (D.getElementById('library-view-menu')) trimViews(); } });
    }, function () { setTimeout(boot, 2000); });
  }
  /* =====================================================================
     THEME SETTINGS - each user's own look: profile menu → "Theme settings" (TV: the Settings page).
     Applied at once and kept by blackfrost-boot.js, per account, on this device
     ===================================================================== */
  var TS = { box: null, tab: 'look', wheel: false, hue: 0, from: null, user: null };
  var SWATCH = [['#f5f5f4', 'Blanc', 'White'], ['#ac2d35', 'Rouge', 'Red'], ['#e08a3c', 'Orange', 'Orange'], ['#3ddc97', 'Vert', 'Green'], ['#4aa8ff', 'Bleu', 'Blue'], ['#9b7bff', 'Violet', 'Violet']];
  var DROP = '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>';
  function hsv(h) { var n = parseInt(h.slice(1), 16), a = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return v / 255; }), M = Math.max.apply(0, a), m = Math.min.apply(0, a), d = M - m, x = 0; if (d) x = M === a[0] ? ((a[1] - a[2]) / d + 6) % 6 : M === a[1] ? (a[2] - a[0]) / d + 2 : (a[0] - a[1]) / d + 4; return [x * 60, M ? d / M : 0, M]; }
  function hex(h, s, v) { function f(n) { var k = (n + h / 60) % 6; return ('0' + Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16)).slice(-2); } return '#' + f(5) + f(3) + f(1); }
  function isTv() { return H.classList.contains('layout-tv') || H.classList.contains('bf-tv'); }
  function isPhone() { return H.classList.contains('layout-mobile'); }
  function accentNow() { return /^#[0-9a-f]{6}$/i.test(CFG.accent || '') ? CFG.accent.toLowerCase() : '#f5f5f4'; }
  // white or grey: no accent scope to choose
  function noHue(h) { var n = parseInt(h.slice(1), 16), a = [n >> 16, (n >> 8) & 255, n & 255]; return Math.max.apply(0, a) - Math.min.apply(0, a) <= 24; }
  function tsReach() { var b = TS.box && TS.box.querySelector('[data-set="reach"]'), r = b && b.closest('.bf-ts-r'); if (r) r.hidden = noHue(accentNow()); }
  function tsSeg(k, label, list, cur) {
    return '<div class="bf-ts-r"><b>' + label + '</b><div class="bf-ts-seg" role="group" aria-label="' + label + '">' + list.map(function (o) {
      return '<button type="button" data-set="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === cur) + '"' + (o[2] ? ' title="' + o[2] + '"' : '') + '>' + o[1] + '</button>';
    }).join('') + '</div></div>';
  }
  function tsSw(attr, label, on, tip) {
    return '<div class="bf-ts-r bf-ts-l"' + (tip ? ' title="' + tip + '"' : '') + '><span>' + label + '</span><button type="button" class="bf-ts-sw" role="switch" aria-checked="' + !!on + '" aria-label="' + label + '" ' + attr + '><i></i></button></div>';
  }
  // what each bar can hold on this server, and whether it shows
  function tsBar(key) {
    var libs = S.views.map(function (v) { return { id: 'lib:' + v.Id, label: v.Name, off: key === 'top' && v.CollectionType !== 'boxsets' }; });
    var all = [{ id: 'home', label: T('home') }].concat(key === 'top' ? [{ id: 'fav', label: T('favs') }] : [], libs, key === 'top' && CFG.req ? [{ id: 'req', label: T('req') }] : [], [{ id: 'search', label: T('search') }], key === 'side' && CFG.req ? [{ id: 'req', label: T('req') }] : []);
    if (key === 'side') {
      if (S.user && S.user.Policy && S.user.Policy.IsAdministrator) all.push({ id: 'dash', label: T('dash') });
      all.push({ id: 'menu', label: T('menu') });
    }
    var shown = barOrder(key, all).map(function (x) { return x.id; });
    var h = all.map(function (it) { return tsSw('data-bar="' + key + '" data-id="' + esc(it.id) + '"', esc(it.label), shown.indexOf(it.id) >= 0); }).join('');
    if (key === 'top' && !isTv()) h += tsSw('data-bar="top" data-id="clock"', T('tsClock'), clockOn());
    return '<div><h3>' + T(key === 'top' ? 'tsTop' : 'tsSide') + '</h3>' + h + '</div>';
  }
  function tsBody() {
    var pc = !isTv() && !isPhone(), a = accentNow(), h = '';
    if (TS.tab === 'look') {
      var known = SWATCH.some(function (x) { return x[0] === a; }), custom = TS.wheel || !known;
      h += '<div class="bf-ts-c"><b>' + T('tsAccent') + '</b><div class="bf-ts-dots">' + SWATCH.map(function (x) {
        var n = x[uiLang() === 'fr' ? 1 : 2]; return '<button type="button" data-set="accent" data-v="' + x[0] + '" title="' + n + '" aria-label="' + n + '" aria-pressed="' + (!custom && a === x[0]) + '" style="background-color:' + x[0] + '"></button>';
      }).join('') + (isTv() ? '' : '<button type="button" class="bf-ts-rb" data-act="wheel" title="' + T('tsCustom') + '" aria-label="' + T('tsCustom') + '" aria-pressed="' + custom + '" aria-expanded="' + TS.wheel + '"></button>') + '</div></div>';
      if (TS.wheel && !isTv()) h += '<div class="bf-ts-pick"><button type="button" class="bf-ts-wh" aria-label="' + T('tsCustom') + '"><i></i></button><div><label><span>' + T('tsLight') + '</span><input type="range" min="20" max="100" data-act="light"></label><label><span>Code</span><input type="text" data-act="hex" maxlength="7" spellcheck="false" autocomplete="off"></label></div></div>';
      h += tsSeg('reach', T('tsReach'), [['standard', T('tsStd'), T('tsStdH')], ['wide', T('tsWide'), T('tsWideH')]], CFG.reach === 'wide' ? 'wide' : 'standard');
      h += '<label class="bf-ts-r"><b>' + T('tsRadius') + '</b><input type="range" min="0" max="28" data-act="radius" value="' + (CFG.radius == null ? 16 : +CFG.radius) + '"><output>' + (CFG.radius == null ? 16 : +CFG.radius) + ' px</output></label>';
      if (pc) h += tsSeg('play', T('tsPlay'), [['corner', T('tsCorner')], ['center', T('tsCenter')]], CFG.play === 'center' ? 'center' : 'corner');
      if (pc) h += '<div>' + tsSw('data-sw="bars"', T('optBars'), CFG.bars !== false, T('optBarsH')) + (DESK_APP ? tsSw('data-sw="calm"', T('optFlat'), CFG.calm === true, T('optFlatH')) : '') + '</div>';
    } else if (TS.tab === 'nav') h += tsBar('top') + tsBar('side');
    else if (TS.tab === 'player') h += '<label class="bf-ts-r' + (CFG.nextEnd === true ? ' no' : '') + '" title="' + T('tsNextH') + '"><b>' + T('tsNext') + '</b><input type="range" min="3" max="60" data-act="next" value="' + nextSecs() + '"' + (CFG.nextEnd === true ? ' disabled' : '') + '><output>' + nextSecs() + ' s</output></label><div>' + tsSw('data-sw="nextEnd"', T('tsNextEnd'), CFG.nextEnd === true) + '</div>';
    else h += '<div>' + tsSw('data-sw="hero"', T('tsHero'), CFG.hero !== false) + (pc ? tsSw('data-sw="back"', T('tsBack'), CFG.back !== false) : '') + '</div>';
    return h;
  }
  function tsPaint() {
    var b = TS.box; if (!b) return;
    var a = D.activeElement, keep = a && b.contains(a) ? tsKey(a) : null, y = b.querySelector('.bf-ts-b').scrollTop;
    [].forEach.call(b.querySelectorAll('[data-tab]'), function (t) { t.setAttribute('aria-pressed', t.getAttribute('data-tab') === TS.tab); });
    b.querySelector('.bf-ts-b').innerHTML = tsBody();
    b.querySelector('.bf-ts-b').scrollTop = y;
    tsPick(); tsReach();
    if (keep) { var n = [].filter.call(b.querySelectorAll('button,input,a'), function (x) { return tsKey(x) === keep; })[0]; if (n) n.focus({ preventScroll: true }); }
  }
  function tsKey(e) { return ['data-set', 'data-v', 'data-sw', 'data-bar', 'data-id', 'data-act', 'data-tab'].map(function (k) { return e.getAttribute(k) || ''; }).join('|') + e.className; }
  function tsPick() {
    var w = TS.box && TS.box.querySelector('.bf-ts-wh'); if (!w) return;
    var c = hsv(accentNow()), k = w.firstChild, li = TS.box.querySelector('[data-act="light"]'), hx = TS.box.querySelector('[data-act="hex"]'), r = c[1] * 50, an;
    if (c[1] >= .02) TS.hue = c[0];
    an = TS.hue * Math.PI / 180;
    k.style.left = 50 + Math.sin(an) * r + '%'; k.style.top = 50 - Math.cos(an) * r + '%'; k.style.backgroundColor = accentNow();
    if (D.activeElement !== li) li.value = Math.round(c[2] * 100);
    if (D.activeElement !== hx) hx.value = accentNow();
  }
  function tsSet(k, v) { if (window.__bfUser) window.__bfUser.set(k, v); tsReach(); }
  function tsWheel(e, w) {
    var r = w.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    TS.hue = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    tsSet('accent', hex(TS.hue, Math.min(1, Math.sqrt(x * x + y * y) / (r.width / 2)), Math.max(.2, TS.box.querySelector('[data-act="light"]').value / 100)));
    tsPick();
  }
  function tsOpen() {
    if (TS.box) return;
    newsDone();
    TS.from = D.activeElement; TS.wheel = false;
    var veil = el('div', 'bf-ts-v'), b = TS.box = el('div', 'bf-ts');
    b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', T('tsOpen'));
    var tabs = [['look', 'tsLook']].concat(isPhone() || !S.views.length || !D.getElementById('bf-rail') ? [] : [['nav', 'tsNav']], [['home', 'tsHome'], ['player', 'tsPlayer']]);
    if (!tabs.some(function (t) { return t[0] === TS.tab; })) TS.tab = 'look';
    b.innerHTML = '<div class="bf-ts-h"><h2>' + T('tsOpen') + '</h2><button type="button" class="bf-ts-x" data-act="close" title="' + T('close') + '" aria-label="' + T('close') + '">' + ic('close') + '</button></div>' +
      '<div class="bf-ts-seg bf-ts-tabs" role="group" aria-label="' + T('tsOpen') + '">' + tabs.map(function (t) { return '<button type="button" data-tab="' + t[0] + '">' + T(t[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="bf-ts-b"></div><div class="bf-ts-f"><button type="button" data-act="reset" title="' + T('tsResetH') + '">' + T('tsReset') + '</button></div>';
    D.body.appendChild(veil); D.body.appendChild(b); TS.veil = veil;
    veil.addEventListener('click', tsClose);
    D.addEventListener('mousedown', tsOut, true); D.addEventListener('click', tsOut, true);
    b.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var act = t.getAttribute('data-act'), k = t.getAttribute('data-set');
      if (act === 'close') return tsClose();
      if (act === 'reset') { TS.wheel = false; window.__bfUser.reset(); return tsPaint(); }
      if (act === 'wheel') { TS.wheel = !TS.wheel; return tsPaint(); }
      if (t.hasAttribute('data-tab')) { TS.tab = t.getAttribute('data-tab'); tsPaint(); b.querySelector('.bf-ts-b').scrollTop = 0; return; }
      if (k) { if (k === 'accent') TS.wheel = false; tsSet(k, t.getAttribute('data-v')); return tsPaint(); }
      if (t.hasAttribute('data-sw')) { tsSet(t.getAttribute('data-sw'), t.getAttribute('aria-checked') !== 'true'); return tsPaint(); }
      if (t.hasAttribute('data-bar')) {
        var nav = JSON.parse(JSON.stringify(CFG.nav || {})), bar = t.getAttribute('data-bar');
        (nav[bar] = nav[bar] || {})[t.getAttribute('data-id')] = t.getAttribute('aria-checked') !== 'true';
        tsSet('nav', nav); tsPaint();
      }
    });
    b.addEventListener('input', function (e) {
      var t = e.target, act = t.getAttribute('data-act');
      if (act === 'radius') { tsSet('radius', +t.value); t.parentNode.querySelector('output').textContent = t.value + ' px'; }
      if (act === 'next') { tsSet('next', +t.value); t.parentNode.querySelector('output').textContent = t.value + ' s'; }
      if (act === 'light') { var c = hsv(accentNow()); tsSet('accent', hex(c[1] < .02 ? TS.hue : c[0], c[1], t.value / 100)); tsPick(); }
      if (act === 'hex' && /^#?[0-9a-f]{6}$/i.test(t.value.trim())) { tsSet('accent', '#' + t.value.trim().replace('#', '').toLowerCase()); tsPick(); }
    });
    b.addEventListener('pointerdown', function (e) { var w = e.target.closest('.bf-ts-wh'); if (w) { try { w.setPointerCapture(e.pointerId); } catch (x) {} tsWheel(e, w); } });
    b.addEventListener('pointermove', function (e) { var w = e.target.closest && e.target.closest('.bf-ts-wh'); if (w && e.buttons) tsWheel(e, w); });
    // the remote's Back key, as Jellyfin passes it on
    b.addEventListener('command', function (e) { if (e.detail && e.detail.command === 'back') { e.preventDefault(); e.stopPropagation(); tsClose(); } });
    window.addEventListener('keydown', tsKeys, true);
    tsPaint();
    ApiClient.getCurrentUser().then(function (u) {   // administrators only: the way to the server's settings
      if (!TS.box || !u || !u.Policy || !u.Policy.IsAdministrator) return;
      var l = el('a', 'bf-ts-srv'); l.href = '#/configurationpage?name=Blackfrost'; l.textContent = T('tsServer'); l.addEventListener('click', function () { TS.from = null; tsClose(); });
      TS.box.querySelector('.bf-ts-f').insertBefore(l, TS.box.querySelector('.bf-ts-f').firstChild);
    }, function () {});
    (isTv() ? b.querySelector('[data-tab]') : b.querySelector('.bf-ts-x')).focus({ preventScroll: true });
    H.classList.add('bf-ts-on');
  }
  // a click beside the window closes it and does nothing else. No layer over the page for that: it held back every
  // hover, so nothing drew the page again after an unfinished picture (see heal)
  function tsOut(e) {
    if (!TS.box || TS.box.contains(e.target) || e.target === TS.veil) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.type === 'click') tsClose();
  }
  function tsClose() {
    if (!TS.box) return;
    D.removeEventListener('mousedown', tsOut, true); D.removeEventListener('click', tsOut, true);
    window.removeEventListener('keydown', tsKeys, true);
    TS.box.remove(); TS.veil.remove(); TS.box = null;
    H.classList.remove('bf-ts-on');
    if (TS.from && TS.from.isConnected) TS.from.focus({ preventScroll: true });
  }
  window.__bfNear = tsNear;   // for the windows of blackfrost-requests.js
  // up and down: the next line first, then what is closest on it
  function tsNear(a, k, list) {
    var mid = function (e) { var q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, m = mid(a), vert = /Up|Down/.test(k), sign = /Down|Right/.test(k) ? 1 : -1;
    var c = list.filter(function (e) { var p = mid(e), d = (vert ? p.y - m.y : p.x - m.x) * sign; return e !== a && d > (vert ? 12 : 2) && (vert || Math.abs(p.y - m.y) < 12); });
    if (vert && c.length) { var near = Math.min.apply(0, c.map(function (e) { return Math.abs(mid(e).y - m.y); })); c = c.filter(function (e) { return Math.abs(mid(e).y - m.y) < near + 12; }); }
    return c.sort(function (p, q) { return Math.abs(mid(p).x - m.x) - Math.abs(mid(q).x - m.x); })[0];
  }
  function tsKeys(e) {
    var b = TS.box, a = D.activeElement; if (!b) return;
    var list = [].filter.call(b.querySelectorAll('button,input,a'), tvVis), i = list.indexOf(a);
    if (e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack') { e.preventDefault(); e.stopImmediatePropagation(); return tsClose(); }
    if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus(); return; }
    if (!/^Arrow/.test(e.key)) return;
    if (a && a.classList.contains('bf-ts-wh')) {
      var c = hsv(accentNow()), s = c[1]; if (s >= .02) TS.hue = c[0];
      if (e.key === 'ArrowLeft') TS.hue = (TS.hue + 355) % 360; if (e.key === 'ArrowRight') TS.hue = (TS.hue + 5) % 360;
      tsSet('accent', hex(TS.hue, Math.max(0, Math.min(1, s + (e.key === 'ArrowUp' ? .05 : e.key === 'ArrowDown' ? -.05 : 0))), c[2])); tsPick();
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (!isTv()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (a && a.type === 'range' && /Left|Right/.test(e.key)) { a.value = +a.value + (e.key === 'ArrowRight' ? 1 : -1); a.dispatchEvent(new Event('input', { bubbles: true })); return; }
    var n = i < 0 ? list[0] : tsNear(a, e.key, list);
    if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }
  }
  // the bars again, with the new entries
  function reNav() {
    if (!D.getElementById('bf-rail')) return;
    var sig = JSON.stringify([CFG.nav, CFG.top, CFG.side]);
    if (reNav.sig === sig) return;
    reNav.sig = sig;
    ['bf-logo', 'bf-cap', 'bf-back', 'bf-rail'].forEach(function (id) { var n = D.getElementById(id); if (n) n.remove(); });
    buildTop(); buildRail(); S.lastHash = null; sync(); ensureClock();
  }
  reNav.sig = JSON.stringify([CFG.nav, CFG.top, CFG.side]);
  window.addEventListener('bf-cfg', function () {
    applyLook(); applyPrefs(); rowArrows(); alignArrows(); bars(); reNav();
    if (CFG.hero !== false && hero && route().home) { ensureHero(); S.peek = 0; }
    window.dispatchEvent(new Event('resize'));
  });

  // the entry: a copy of one of the menu's own lines, so it looks the same on every version
  function tsEntry() {
    var menu = D.querySelector('#app-user-menu .MuiList-root'), dash = route().dash || /^#\/configurationpage/.test(location.hash);
    if (menu && !dash && !menu.querySelector('.bf-ts-i')) {
      var set = menu.querySelector('a[href*="mypreferencesmenu"]'), model = menu.querySelector('li.MuiMenuItem-root'), after = set;
      if (!set || !model) return;
      // below "Client settings", which only the apps have (a group of its own), else below Settings
      var cs = menu.querySelector('svg[data-testid^="AppSettingsAlt"]');
      if (cs && cs.closest('.MuiMenuItem-root')) after = cs.closest('.MuiMenuItem-root');
      var li = model.cloneNode(true), tx = li.querySelector('.MuiListItemText-primary') || li.querySelector('.MuiListItemText-root') || li, sv = li.querySelector('svg');
      li.classList.add('bf-ts-i'); li.classList.remove('Mui-focusVisible'); li.tabIndex = -1;
      tx.textContent = T('tsOpen');
      if (sv) sv.outerHTML = '<svg class="bf-ic" viewBox="0 0 24 24" aria-hidden="true">' + DROP + '</svg>';
      var go = function (e) {
        e.preventDefault(); e.stopPropagation();
        var bd = D.querySelector('#app-user-menu .MuiBackdrop-root');
        if (bd) bd.click();
        setTimeout(tsOpen, 60);
      };
      li.addEventListener('click', go);
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') go(e); });
      after.parentNode.insertBefore(li, after.nextSibling);
    }
    // TV: no such menu, the avatar opens the Settings page
    var pg = isTv() && D.querySelector('#myPreferencesMenuPage:not(.hide)'), m2 = pg && pg.querySelector('.lnkDisplayPreferences');
    if (m2 && !pg.querySelector('.bf-ts-i')) {
      var a = m2.cloneNode(true), t2 = a.querySelector('.listItemBodyText'), i2 = a.querySelector('.material-icons');
      a.classList.add('bf-ts-i'); a.classList.remove('lnkDisplayPreferences'); a.setAttribute('href', '#');
      if (t2) t2.textContent = T('tsOpen');
      if (i2) i2.className = i2.className.replace(/\btv\b|\bdisplay_settings\b/g, '').trim() + ' palette';
      a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); tsOpen(); });
      m2.parentNode.insertBefore(a, m2.nextSibling);
    }
  }

  /* ---------- the note under the profile picture: shown until it is closed (or used), then never again for this
     account, on any device: a mark is kept here and in the account's display preferences (a record of ours,
     "blackfrost"; Jellyfin's own are not touched) ---------- */
  var NW = { id: 'theme-settings', ask: false, show: false, el: null, uid: '' };
  function newsKey() { return 'bf-news-' + ApiClient.getCurrentUserId(); }
  function newsSeen() { try { return localStorage.getItem(newsKey()) === NW.id; } catch (x) { return true; } }
  function newsDone() {
    NW.show = false; NW.ask = true;
    if (NW.el) { NW.el.remove(); NW.el = null; }
    if (newsSeen()) return;
    try { localStorage.setItem(newsKey(), NW.id); } catch (x) {}
    var u = ApiClient.getCurrentUserId();
    ApiClient.getDisplayPreferences('blackfrost', u, 'blackfrost').then(function (p) {
      p.CustomPrefs = p.CustomPrefs || {}; p.CustomPrefs.news = NW.id;
      return ApiClient.updateDisplayPreferences('blackfrost', p, u, 'blackfrost');
    }).catch(function () {});
  }
  function news() {
    if (!window.ApiClient || !ApiClient.getCurrentUserId || !ApiClient.getCurrentUserId() || isTv()) return;
    var u = ApiClient.getCurrentUserId();
    if (NW.uid !== u) { NW.uid = u; NW.ask = NW.show = false; if (NW.el) { NW.el.remove(); NW.el = null; } }
    if (!NW.ask) {
      NW.ask = true;
      if (newsSeen()) return;
      ApiClient.getDisplayPreferences('blackfrost', u, 'blackfrost').then(function (p) {
        if (p && p.CustomPrefs && p.CustomPrefs.news === NW.id) { try { localStorage.setItem(newsKey(), NW.id); } catch (x) {} return; }
        NW.show = NW.uid === u; news();
      }, function () { NW.ask = false; });
      return;
    }
    if (!NW.show) return;
    var bt = D.querySelector('header.MuiAppBar-root button[aria-controls="app-user-menu"]'), r = route(), q = bt && bt.getBoundingClientRect();
    var ok = q && q.width && r.chrome && !r.dash && !/^#\/configurationpage/.test(r.hash) && !H.classList.contains('bf-homewait') && !D.querySelector('.dialogContainer .dialog.opened');
    // again soon: the page can become ready without changing any more, and nothing would then show the note
    if (!ok) { if (NW.el) NW.el.classList.add('off'); clearTimeout(NW.t); if (r.chrome && !r.dash) NW.t = setTimeout(news, 700); return; }
    if (!NW.el) {
      NW.el = el('div', 'bf-news', '<div><b>' + T('nwTitle') + '</b><p>' + T('nwText') + '</p></div><button type="button" class="bf-news-x" title="' + T('close') + '" aria-label="' + T('close') + '">' + ic('close') + '</button>');
      NW.el.setAttribute('role', 'status');
      NW.el.querySelector('.bf-news-x').addEventListener('click', newsDone);
      D.body.appendChild(NW.el);
    }
    NW.el.classList.remove('off');
    // under the picture, its arrow on the picture's middle, never past the window's edge
    var w = NW.el.offsetWidth, mid = q.left + q.width / 2, x = Math.max(12, Math.min(innerWidth - w - 16, mid - w / 2));
    NW.el.style.left = x + 'px'; NW.el.style.top = q.bottom + 12 + 'px'; NW.el.style.setProperty('--bf-nx', mid - x + 'px');
  }
  window.addEventListener('resize', function () { if (NW.show) news(); });
  window.addEventListener('hashchange', function () { tsClose(); setTimeout(news, 80); });
  bfWatch(function () { if (window.__bfUser) window.__bfUser.check(); tsEntry(); news(); });

  /* ---------- next episode: Jellyfin's box counts down to the very end of the file. Here it counts down a few
     seconds from the moment it shows (10, or this user's choice), then presses its own "Start now".
     Time is read from Jellyfin's own count, so a pause holds it, and a jump in the film does not eat it. Left as it is:
     autoplay off (no count is shown), "wait for the end", and SyncPlay, where every member's press would skip one ---------- */
  function nextSecs() { var n = +CFG.next; return n >= 3 && n <= 60 ? Math.round(n) : 10; }
  var NX = { box: null, left: 0, last: null, ok: false };
  function nextUp() {
    var b = D.querySelector('.upNextContainer.upNextDialog:not(.hide):not(.upNextDialog-hidden)'), t = b && b.querySelector('.upNextDialog-countdownText');
    if (!t) { if (!b) NX.box = null; return; }
    if (t.bfOurs) return;   // our own writing: Jellyfin makes a new element at each count
    var m = /\d+/.exec(t.textContent); if (!m) return;
    var end = +m[0];
    if (NX.box !== b) {
      NX.box = b; NX.left = nextSecs(); NX.last = end; NX.ok = false; NX.wait = CFG.nextEnd !== true;
      var me = b;
      if (CFG.nextEnd !== true) ApiClient.getJSON(ApiClient.getUrl('SyncPlay/List')).then(function (l) {
        return ApiClient.getCurrentUser().then(function (u) { return (l || []).some(function (g) { return (g.Participants || []).indexOf(u.Name) >= 0; }); });
      }).catch(function () { return false; }).then(function (group) { if (NX.box !== me) return; NX.ok = !group; NX.wait = false; var q = me.querySelector('.upNextDialog-countdownText'); if (q) { q.style.visibility = ''; nextUp(); } });
    }
    var d = NX.last - end; NX.last = end;
    if (d > 0 && d <= 3) NX.left -= d;
    t.style.visibility = NX.wait ? 'hidden' : '';   // no "30 s" for an instant before "10 s"
    if (!NX.ok || NX.left >= end) return;
    t.bfOurs = true;
    t.textContent = t.textContent.replace(/\d+/, Math.max(0, NX.left));
    if (NX.left <= 0) { NX.ok = false; var go = b.querySelector('.btnStartNow'); if (go) go.click(); }
  }
  bfWatch(function () {}, { always: true, now: nextUp });

  /* ---------- player: the episode list (InPlayerEpisodePreview) is for episodes only ----------
     its OSD button stays hidden (CSS) until the session says an episode is playing: html.bf-pep */
  function playerKind() {
    H.classList.remove('bf-pep');
    if (!/^#\/video/.test(location.hash) || !window.ApiClient || !ApiClient.getSessions) return;
    var tries = 0, at = location.hash, gen = S.pkGen = (S.pkGen || 0) + 1;   // one loop per player visit
    (function ask() {
      if (gen !== S.pkGen || location.hash !== at) return;
      ApiClient.getSessions({ deviceId: ApiClient.deviceId() }).then(function (l) {
        if (gen !== S.pkGen || location.hash !== at) return;
        var me = (l || []).filter(function (x) { return x.NowPlayingItem; })[0];
        if (me) H.classList.toggle('bf-pep', me.NowPlayingItem.Type === 'Episode');
        // checked again while the player is open: the session can still name the previous title for a moment,
        // and the next item (autoplay) can be a film after an episode
        setTimeout(ask, ++tries < 6 ? 1000 : 5000);
      }, function () { setTimeout(ask, 5000); });
    })();
  }
  /* ---------- library pager: the page number between ‹ and › ----------
     Jellyfin only says "1-100 de 400" (the chip). The page size is read from a full page (start-end) and kept,
     since the last page can be shorter; the number is drawn by CSS from data-bf-pg on the button group
     (nothing is inserted between React's own buttons). */
  var PG_SIZES = [100, 60, 50, 40, 30, 20, 10];
  function pageNum() {
    var bar = D.querySelector('header.MuiAppBar-root > .MuiToolbar-root + .MuiToolbar-root');
    if (!bar) return;
    var prev = bar.querySelector('svg[data-testid="NavigateBeforeIcon"]'), grp = prev && prev.closest('.MuiButtonGroup-root');
    var chip = bar.querySelector('.MuiChip-label');
    if (!grp || !chip) return;
    var m = chip.textContent.match(/(\d[\d\s.,]*)\s*[-–]\s*(\d[\d\s.,]*)\D+(\d[\d\s.,]*)/), v = '';
    if (m) {
      var n = function (x) { return +x.replace(/\D/g, ''); }, a = n(m[1]), z = n(m[2]), t = n(m[3]), size;
      if (z < t) size = S.pgSize = z - a + 1;
      else if (a === 1) size = Math.max(t, 1);
      else size = S.pgSize && (a - 1) % S.pgSize === 0 ? S.pgSize : PG_SIZES.filter(function (k) { return (a - 1) % k === 0; })[0] || (a - 1);
      v = (Math.floor((a - 1) / size) + 1) + '\u2009/\u2009' + Math.max(1, Math.ceil(t / size));
    }
    if (grp.getAttribute('data-bf-pg') !== v) grp.setAttribute('data-bf-pg', v);
  }
  /* ---------- daily server restart (off unless set in the settings): only for someone in the player, 15 s before,
     a countdown at the top of the player (top centre: subtitles stay readable), gone at 0. Times are the
     server's (Date header of its answers, its time zone), not the device's ---------- */
  var RT = /^(\d{1,2}):(\d{2})$/.exec(CFG.warnAt || ''), RB = { h: RT ? +RT[1] : 4, m: RT ? +RT[2] : 30, tz: CFG.tz || 'UTC', warn: 15 };
  var rb = { off: 0, synced: 0, fmt: null, on: false, el: null, timer: 0 };
  function rbSync() {
    var A = window.ApiClient;
    if (!A || !A.getUrl) return;
    var t = Date.now();
    fetch(A.getUrl('System/Info/Public'), { cache: 'no-store' }).then(function (r) {
      var d = Date.parse(r.headers.get('Date') || '');
      // the header counts whole seconds: the server's time is d + 0.5 s at the middle of the request
      if (d) { rb.off = d + 500 - (t + Date.now()) / 2; rb.synced = Date.now(); }
    }).catch(function () {});
  }
  // seconds until the restart, in the server's wall-clock time (negative: just passed); null without Intl time zones
  function rbLeft() {
    if (!rb.fmt) try {
      rb.fmt = new Intl.DateTimeFormat('en-GB', { timeZone: RB.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    } catch (e) { return null; }
    var now = new Date(Date.now() + rb.off), p = {};
    rb.fmt.formatToParts(now).forEach(function (x) { p[x.type] = +x.value; });
    var left = RB.h * 3600 + RB.m * 60 - (p.hour % 24) * 3600 - p.minute * 60 - p.second - now.getMilliseconds() / 1000;
    if (left > 43200) left -= 86400; else if (left <= -43200) left += 86400;
    return left;
  }
  function rbCard() {
    if (rb.el && rb.el.parentNode) return rb.el;
    var c = rb.el = el('div', 'bf-rst');
    c.id = 'bf-rst'; c.setAttribute('role', 'status'); c.setAttribute('aria-live', 'polite');
    c.innerHTML = '<span class="bf-rst-ring"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16"/>' +
      '<circle class="bf-rst-arc" cx="18" cy="18" r="16"/></svg><b></b></span>' +
      '<span class="bf-rst-tx"><b></b><span></span></span>';
    D.body.appendChild(c);
    return c;
  }
  function rbTick() {
    clearTimeout(rb.timer);
    var next = 30000, left = window.ApiClient ? rbLeft() : null;
    if (left == null) { rb.timer = setTimeout(rbTick, next); return; }
    if (!rb.synced) rbSync();
    // the server's time, read again in the 10 minutes before (a device clock drifts; an app can sleep for hours)
    if (left > 0 && left < 600 && Date.now() - rb.synced > 300000) rbSync();
    var show = left > 0 && left <= RB.warn && playing();
    if (show) {
      var c = rbCard(), n = Math.ceil(left);
      c.querySelector('.bf-rst-tx b').textContent = T('rbSoon');
      c.querySelector('.bf-rst-tx span').textContent = T('rbBack');
      c.querySelector('.bf-rst-ring b').textContent = n;
      c.querySelector('.bf-rst-arc').style.strokeDashoffset = String(Math.round((1 - left / RB.warn) * 10053) / 100);   // 2π × 16
      c.classList.add('on');
      next = Math.max(50, Math.min(250, (left - n + 1) * 1000 + 20));
    } else {
      if (rb.on && rb.el) rb.el.classList.remove('on');
      if (left > RB.warn && left < 120) next = Math.max(250, Math.min(next, (left - RB.warn) * 1000));
      else if (left > 0 && left <= RB.warn) next = 250;   // in the last seconds: someone may open the player
    }
    rb.on = show;
    rb.timer = setTimeout(rbTick, next);
  }
  // a sleeping tab or app wakes up late: look again at once
  if (CFG.warn && RT) {
    D.addEventListener('visibilitychange', function () { if (!D.hidden) rbTick(); });
    rbSync(); rbTick();
  }

  /* ---------- metadata language (plugin Blackfrost) ----------
     The server rewrites titles and summaries per device. A web-based client (browser, desktop app, Android
     app, LG and Samsung TV) reports its display language for itself, at each page load; Android TV is set in the
     plugin page. When that changes the language, the page loads once more.
     Without the plugin the call answers 404: asked again 10 minutes later, nothing else happens. */
  // Jellyfin keeps its lists in IndexedDB and shows them again for a minute after a reload: forget them first
  function dropLists(done) {
    var over = false, end = function () { if (!over) { over = true; done(); } };
    setTimeout(end, 1500);
    try {
      var o = indexedDB.open('keyval-store');
      o.onerror = o.onblocked = end;
      o.onsuccess = function () {
        try {
          var t = o.result.transaction('keyval', 'readwrite'), st = t.objectStore('keyval');
          st.delete('jellyfin-query-cache'); st.delete('query-cache');
          t.oncomplete = t.onerror = t.onabort = end;
        } catch (x) { end(); }
      };
    } catch (x) { end(); }
  }
  var repSent = null;
  function reportLang() {
    var A = window.ApiClient;
    if (!A || !A.getCurrentUserId || !A.getCurrentUserId() || !A.deviceId) return;
    var lang = displayLang().toLowerCase().split(/[-_]/)[0];   // the setting, not <html lang> (still the device's at startup)
    if (!/^[a-z]{2}$/.test(lang)) return;
    var key = 'bf-i18n:' + A.deviceId() + ':' + A.getCurrentUserId(), was = null;
    // once per page load and per change: the server can have forgotten an earlier report (device removed there)
    if (repSent === key + lang) return;
    try { was = localStorage.getItem(key); } catch (x) {}
    if (was && was.indexOf('404:') === 0 && Date.now() - +was.slice(4) < 6e5) return;
    repSent = key + lang;
    A.ajax({ type: 'POST', url: A.getUrl('Blackfrost/MyDevice', { language: lang }) }).then(function (r) {
      try { localStorage.setItem(key, lang); } catch (x) {}
      return r && typeof r.json === 'function' && r.status !== 204 ? r.json() : r;
    }).then(function (r) {
      // what is on screen was loaded in the other language: load it again, once per session, never over the player
      if (!r || r.changed !== true || H.classList.contains('bf-playing')) return;
      try {
        if (sessionStorage.getItem('bf-i18n-re') === lang) return;
        sessionStorage.setItem('bf-i18n-re', lang);
      } catch (x) { return; }
      // the dashboard shows no such list, and may hold settings not saved yet
      var calm = /^#\/(dashboard|metadata|configurationpage)/i.test(location.hash);
      dropLists(function () { if (!calm) location.reload(); });
    }, function (e) {
      if (e && e.status === 404) try { localStorage.setItem(key, '404:' + Date.now()); } catch (x) {}
      else if (e && e.status) repSent = null;
    });
  }
  // Jellyfin moves to the player with history.pushState (no hashchange event): watch the address itself
  var pkHash = null;
  setInterval(function () { if (location.hash !== pkHash) { pkHash = location.hash; playerKind(); reportLang(); } }, 700);
  boot();
})();
