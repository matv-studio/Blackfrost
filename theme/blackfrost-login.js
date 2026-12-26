/* =====================================================================
   BLACKFROST · login wall + browser note · v0.2
   Loaded by blackfrost-boot.js on every page, signed in or not.
   1. Sign-in page: a still wall of posters remembered by the pages script
      during the last signed-in visit on this device (nothing is fetched
      while signed out except those poster images).
   2. Browser note (#bf-webnote): in a plain web browser only, on Home and on
      the sign-in page, a band asks to use the Jellyfin app instead. Never in
      the apps: they add window.NativeShell (desktop app, Android, iOS, Samsung,
      LG); Android TV / Fire TV / Xiaomi boxes use a native app that never runs
      this script. Shown again at every page load and after every sign-in;
      × or Escape hides it until then.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__bfLg) return;
  window.__bfLg = true;
  var CFG = window.__bfCfg || {};
  var D = document, H = D.documentElement;
  // words follow the app's display language (<html lang>): French, else English
  var STR = {
    fr: { android: 'Installer l’app Android', ios: 'Installer l’app iPhone', desktop: 'Télécharger l’app', warn: 'Avertissement',
          title: 'Le navigateur surcharge le serveur et cause des bugs de lecture',
          body: 'L’application Jellyfin lit plus de formats que le navigateur, sans conversion par le serveur.',
          close: 'Fermer', hide: 'Masquer jusqu’au prochain chargement' },
    en: { android: 'Install the Android app', ios: 'Install the iPhone app', desktop: 'Download the app', warn: 'Warning',
          title: 'The browser overloads the server and causes playback bugs',
          body: 'The Jellyfin app plays more formats than the browser, with no conversion by the server.',
          close: 'Close', hide: 'Hide until the next load' }
  };
  // Jellyfin keeps the display language on this device only (localStorage "<userId>-language", "language" when
  // signed out); empty = automatic = the device's language. Read there rather than on <html lang>, which still
  // holds the device's language while the theme is being built
  function uiLang() {
    var s = null;
    try {
      var u = window.ApiClient && ApiClient.getCurrentUserId && ApiClient.getCurrentUserId();
      s = localStorage.getItem(u ? u + '-language' : 'language');
    } catch (e) { s = null; }
    return /^fr\b/i.test(s || D.documentElement.getAttribute('data-culture') || navigator.language || '') ? 'fr' : 'en';
  }
  function T(k) { return STR[uiLang()][k] || STR.en[k]; }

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

  /* ---------- 1. login wall ---------- */
  function wall() {
    var page = D.querySelector('#loginPage:not(.hide)');
    if (!page || page.querySelector('.bf-wall')) return;
    var w = null;
    try { w = JSON.parse(localStorage.getItem('bf-wall') || 'null'); } catch (x) {}
    if (!w || !w.imgs || w.imgs.length < 12) return;
    var base = (w.base || '').replace(/\/$/, '') + '/', imgs = w.imgs, cols = '';
    for (var c = 0; c < 6; c++) {
      var six = '';
      for (var k = 0; k < 6; k++) six += '<img alt="" decoding="async" src="' + base + imgs[(c * 5 + k * 7) % imgs.length] + '">';
      cols += '<div class="bf-wall-col' + (c % 2 ? ' rev' : '') + '" style="animation-duration:' + (64 + c * 9) + 's">' + six + six + '</div>';
    }
    var el = D.createElement('div');
    el.className = 'bf-wall';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="bf-wall-grid">' + cols + '</div>';
    page.insertBefore(el, page.firstChild);
  }

  /* ---------- 2. browser note ---------- */
  var LINK = {
    desktop: 'https://github.com/jellyfin/jellyfin-desktop/releases/tag/v1.12.0',
    android: 'https://play.google.com/store/apps/details?id=org.jellyfin.mobile',
    ios: 'https://apps.apple.com/app/jellyfin-mobile/id1480192618'
  };
  var UA = navigator.userAgent || '';
  var IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var closed = false, wasLogin = false, showT = 0, cssT = 0;

  // a plain web browser? Every check must say yes
  function isWeb() {
    if (window.NativeShell) return false;                                   // Jellyfin apps built on the web client
    if (H.classList.contains('layout-tv')) return false;                    // 10-foot layout (TV box, TV browser)
    if (/QtWebEngine|Jellyfin ?(?:Media ?Player|Desktop)|; wv\)|Tizen|Web0S|webOS|SMART-TV|SmartTV|HbbTV|AFT[A-Z]|Android TV|GoogleTV|CrKey|BRAVIA|MiBOX/i.test(UA)) return false;
    if (IOS && !/Safari\//.test(UA)) return false;                          // iOS app web view (Safari, Chrome, Firefox all say Safari/)
    try {
      var n = decodeURIComponent((window.ApiClient && window.ApiClient.appName && window.ApiClient.appName()) || '');
      if (/Media Player|Desktop|Android|iOS|iPadOS|Tizen|webOS/i.test(n)) return false;
    } catch (x) {}
    return true;
  }
  function where() {
    var h = location.hash || '#/';
    if (/^#\/login/.test(h)) return 'login';
    if (h === '#/' || /^#\/(home)?(\?(?!.*tab=1).*)?$/.test(h)) return 'home';
    return '';
  }
  var IC_SERVER = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="6.5" rx="2"/><rect x="4" y="13.5" width="16" height="6.5" rx="2"/><path d="M7.5 7.25h.01M7.5 16.75h.01M11 7.25h5.5"/><path d="M14.5 14.5l-1.6 2.3h2.4l-1.6 2.3"/></svg>';
  var IC_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>';
  var IC_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function build() {
    var mob = H.classList.contains('layout-mobile');
    var os = mob && /Android/.test(UA) ? 'android' : (mob && IOS ? 'ios' : 'desktop');
    var label = T(os);
    var tip = os === 'android' ? 'Google Play · Jellyfin' : (os === 'ios' ? 'App Store · Jellyfin Mobile' : 'Jellyfin Media Player 1.12 · Windows, Mac, Linux');
    var n = D.createElement('div');
    n.id = 'bf-webnote';
    n.setAttribute('role', 'region');
    n.setAttribute('aria-label', T('warn'));
    n.innerHTML = '<span class="bf-wn-ic">' + IC_SERVER + '</span>' +
      '<span class="bf-wn-tx"><b>' + T('title') + '</b><span>' + esc(CFG.noteText || T('body')) + '</span></span>' +
      '<a class="bf-wn-go" target="_blank" rel="noopener noreferrer" href="' + LINK[os] + '" title="' + tip + '">' + IC_DOWN + '<span>' + label + '</span></a>' +
      '<button type="button" class="bf-wn-x" aria-label="' + T('close') + '" title="' + T('hide') + '">' + IC_X + '</button>';
    n.querySelector('.bf-wn-x').addEventListener('click', close);
    return n;
  }
  function close() {
    closed = true;
    var n = D.getElementById('bf-webnote');
    if (!n) return;
    n.classList.add('out');
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); refit(); }, 220);
  }
  // the billboard (main script) keeps clear of the band: it re-fits on resize, after the entry animation
  function refit() { try { window.dispatchEvent(new Event('resize')); } catch (x) {} }
  function drop() {
    clearTimeout(showT); showT = 0;
    var n = D.getElementById('bf-webnote');
    if (n && n.parentNode && !n.classList.contains('out')) { n.parentNode.removeChild(n); refit(); }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function note() {
    if (!CFG.note) return;
    var w = where();
    // after a sign-in (leaving the sign-in page) the band comes back
    if (wasLogin && w !== 'login') closed = false;
    wasLogin = w === 'login';
    if (!w || closed || !isWeb()) { drop(); return; }
    // only with the theme CSS (the band would be unstyled without it); a cold load can get here before
    // the CSS and then see no further change on the page: look again a little later
    if (!getComputedStyle(H).getPropertyValue('--bf-k').trim()) {
      if (!cssT) cssT = setTimeout(function () { cssT = 0; note(); }, 500);
      return;
    }
    var n = D.getElementById('bf-webnote');
    if (n) { if (!n.classList.contains('out')) place(n, w); return; }
    // a beat after the page shows, so the band does not cover the loading
    if (!showT) showT = setTimeout(function () { showT = 0; if (where() === w && !closed && !D.getElementById('bf-webnote')) { place(build(), w); setTimeout(refit, 460); } }, 600);
  }
  // desktop: a band across the page; phone layout or a window under 760 px: a card
  function place(n, w) {
    var mob = H.classList.contains('layout-mobile');
    var cls = 'bf-wn' + (mob || innerWidth < 760 ? ' bf-wn-card' : '') + (w === 'home' ? ' bf-wn-home' : ' bf-wn-login') + (mob ? ' bf-wn-mob' : '');
    if (n.className !== cls) n.className = cls;
    if (w === 'login') {
      var page = D.querySelector('#loginPage:not(.hide)');
      if (!page) return;
      var box = page.querySelector(':scope > .margin-auto-y');
      if (n.parentNode !== page || n.nextElementSibling !== box) page.insertBefore(n, box || null);
      // the sign-in page keeps Jellyfin's top bar (logo): the band starts under it
      var bar = D.querySelector('header.MuiAppBar-root'), lim = 0;
      if (bar) { var rb = bar.getBoundingClientRect(); if (rb.height && getComputedStyle(bar).visibility !== 'hidden') lim = rb.bottom; }
      var mt = Math.max(0, Math.ceil(lim + 12 - (page.getBoundingClientRect().top + parseFloat(getComputedStyle(page).paddingTop || 0)))) + 'px';
      if (n.style.marginTop !== mt) n.style.marginTop = mt;
    } else if (n.parentNode !== D.body) D.body.appendChild(n);
  }
  D.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && D.getElementById('bf-webnote') && !D.querySelector('.dialogContainer .dialog')) close();
  });
  window.addEventListener('hashchange', function () { setTimeout(note, 60); });
  var rz = 0;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(note, 200); });

  bfWatch(function () {
    note();
    if (/^#\/(login|selectserver|startup)/.test(location.hash || '')) wall();   // only the sign-in pages need the wall
  });
  wall();
  note();
})();
