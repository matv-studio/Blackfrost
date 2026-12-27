/* =====================================================================
   BLACKFROST - loader. The plugin serves this file as Blackfrost/boot.js with window.__bfBoot in front of it:
   { mode: off | me | all, files: Blackfrost/theme/<id>, cfg: settings, tz: server time zone }.
   It adds the style sheet and the scripts, and turns the settings into CSS variables.
   mode "me": only for the account that chose it (asked to the server once signed in, remembered on this device
   so the next load does not wait).
   ===================================================================== */
(function () {
  'use strict';
  var B = window.__bfBoot;
  if (!B || window.__bfBooted || B.mode === 'off') return;
  window.__bfBooted = true;
  var D = document, H = D.documentElement, C = window.__bfCfg = {}, link = null, on = false;
  var src = D.currentScript && D.currentScript.src || '', BASE = src.replace(/\/Blackfrost\/boot\.js.*$/i, '');

  /* ---------- everyone's own settings ("Theme settings", in the profile menu) ----------
     Kept in this browser or app, one record per account: localStorage "bf-user-<account>", only what was chosen.
     They are laid over the server's settings here, so neither a theme update nor a change on the plugin page
     touches them. The scripts read the result in window.__bfCfg, always the same object. */
  function who() {
    var A = window.ApiClient, u = A && A.getCurrentUserId && A.getCurrentUserId();
    if (u) return u;
    try {   // before Jellyfin has started: the account last used here
      var s = (JSON.parse(localStorage.getItem('jellyfin_credentials')) || {}).Servers || [];
      s = s.filter(function (x) { return x.UserId; }).sort(function (a, b) { return (b.DateLastAccessed || 0) - (a.DateLastAccessed || 0); });
      return s[0] ? s[0].UserId : '';
    } catch (x) { return ''; }
  }
  function read(k) { try { var o = JSON.parse(localStorage.getItem(k)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (x) { return {}; } }
  var MINE = ['accent', 'reach', 'radius', 'play', 'bars', 'calm', 'hero', 'back', 'nav', 'next', 'nextEnd'], uid = who(), mine = {};
  function resolve() {
    var old = read('bf-prefs'), k;   // the two choices of Settings > Display, up to theme 1.0.8
    mine = uid ? read('bf-user-' + uid) : {};
    for (k in C) delete C[k];
    Object.assign(C, B.cfg || {}, { tz: B.tz, req: B.req === true });   // req: this plugin has the requests
    ['bars', 'calm'].forEach(function (n) { if (typeof old[n] === 'boolean') C[n] = old[n]; });
    MINE.forEach(function (n) { if (mine[n] != null) C[n] = mine[n]; });
  }
  function changed() { resolve(); if (on) vars(); window.dispatchEvent(new Event('bf-cfg')); }
  resolve();
  window.__bfUser = {
    set: function (k, v) {
      if (!uid || MINE.indexOf(k) < 0) return;
      mine = read('bf-user-' + uid); mine[k] = v;
      try { localStorage.setItem('bf-user-' + uid, JSON.stringify(mine)); } catch (x) {}
      changed();
    },
    reset: function () { try { localStorage.removeItem('bf-user-' + uid); localStorage.removeItem('bf-prefs'); } catch (x) {} changed(); },
    any: function () { return Object.keys(mine).length > 0 || Object.keys(read('bf-prefs')).length > 0; },
    // another account has signed in without a new page
    check: function () { var u = who(); if (u && u !== uid) { uid = u; changed(); } }
  };
  window.addEventListener('storage', function (e) { if (e.key === 'bf-user-' + uid) changed(); });   // another tab
  function file(n) { return BASE + '/Blackfrost/theme/' + B.id + '/' + n; }

  /* ---------- settings → CSS variables ---------- */
  var FROST = 'M12 2v20M3.34 7l17.32 10M20.66 7L3.34 17M9 4l3 3 3-3M9 20l3-3 3 3M3.5 10.6l4.1-1.1-1.1-4.1M20.5 13.4l-4.1 1.1 1.1 4.1M20.5 10.6l-4.1-1.1 1.1-4.1M3.5 13.4l4.1 1.1-1.1 4.1';
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function vars() {
    var a = /^#[0-9a-f]{6}$/i.test(C.accent || '') ? C.accent.toLowerCase() : '#f5f5f4', c = rgb(a), st = H.style, logo = 'none';
    var light = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 128;
    st.setProperty('--bf-accent', a);
    st.setProperty('--bf-accent-rgb', c.join(' '));
    // seen on the page's near-black (3:1): lightened only when needed
    var lum = function (v) { return v.reduce(function (t, x, i) { x /= 255; return t + [.2126, .7152, .0722][i] * (x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); }, 0); };
    var fg = c.slice(), w = 0;
    while ((lum(fg) + .05) / .053 < 3 && (w += .04) < 1) fg = c.map(function (x) { return Math.round(x + (255 - x) * w); });
    st.setProperty('--bf-accent-fg', 'rgb(' + fg.join(',') + ')');
    st.setProperty('--bf-ts-dot', lum(fg) > .4 ? '#0a0a0b' : '#fff');   // the switch's dot on it
    // buttons: tinted glass. A light accent with little colour (white, grey, pale tones) turns to dull grey as glass:
    // it gets denser, up to 88 %, and its text dark. Text: whichever reads best on the result
    var M = Math.max.apply(0, c), k = function (x) { return Math.max(0, Math.min(1, x)); };
    var up = k((.4 - (M ? (M - Math.min.apply(0, c)) / M : 0)) / .28) * k((lum(c) - .35) / .3), o = .42 + .46 * up;
    var a1 = function (x) { return 'rgb(' + c.join(' ') + ' / ' + x.toFixed(3) + ')'; }, seen = lum(c.map(function (x) { return x * o + 10 * (1 - o); }));
    st.setProperty('--bf-btn', 'linear-gradient(' + a1(o) + ',' + a1(o) + ') rgba(10,10,11,.6)');
    st.setProperty('--bf-btn-ring', 'inset 0 0 0 1px ' + a1(.55 + .35 * up));
    st.setProperty('--bf-btn-ink', (seen + .05) / .053 > 1.05 / (seen + .05) ? '#0a0a0b' : '#ffffff');
    H.classList.toggle('bf-pale', up > .3);
    st.setProperty('--bf-accent-ink', light ? '#0a0a0b' : '#ffffff');
    // white, grey: nothing to extend, the scope only means something with a colour
    H.classList.toggle('bf-wide', C.reach === 'wide' && Math.max.apply(0, c) - Math.min.apply(0, c) > 24);
    if (C.radius != null && isFinite(C.radius)) st.setProperty('--bf-r-card', Math.max(0, Math.min(40, +C.radius)) + 'px');
    if (C.logo === 'jellyfin') logo = BASE + '/web/favicons/touchicon144.png';
    else if (C.logo === 'image' && C.logoUrl) logo = /^(https?:)?\/\//.test(C.logoUrl) ? C.logoUrl : BASE + '/' + C.logoUrl.replace(/^\/+/, '');
    else if (C.logo !== 'none') logo = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="' + (light || Math.max.apply(0, c) > 150 ? a : '#f5f5f4') + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + FROST + '"/></svg>').replace(/'/g, '%27');
    st.setProperty('--bf-logo', logo === 'none' ? 'none' : 'url("' + logo.replace(/["\\\n]/g, '') + '")');
  }

  /* ---------- the style sheet leaves the dashboard and the metadata editor alone (as Jellyfin's own custom CSS) ---------- */
  function place() {
    if (!link) return;
    var off = /^#\/(dashboard|metadata|configurationpage|wizard)/i.test(location.hash);
    // media, not disabled: a sheet disabled while it is still on its way can come out enabled
    var m = off ? 'not all' : 'all';
    if (link.media !== m) link.media = m;
    if (D.body && link.parentNode !== D.body) D.body.appendChild(link);   // after every sheet of <head>
  }
  function wrap(k) { var f = history[k]; history[k] = function () { var r = f.apply(this, arguments); place(); return r; }; }

  // a server that still has an earlier copy of this theme (custom CSS + JavaScript Injector): it steps aside here
  function oldOut() {
    window.__bfLoaded = window.__bfPages = window.__bfLogin = true;
    new MutationObserver(function (l) {
      l.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) {
        var s = n.nodeName === 'STYLE' ? [n] : n.querySelectorAll ? n.querySelectorAll('style') : [];
        [].forEach.call(s, function (x) { if (/^\s*\/\* BOAREDFLIX/.test(x.textContent)) x.media = 'not all'; });
      }); });
    }).observe(H, { childList: true, subtree: true });
  }

  // with a mouse, Jellyfin moves its rows itself: never a scroll bar, always its own arrows. It asks exactly this
  // question, for nothing else: answered no, the rows scroll natively and the theme shows a bar or its arrows
  function nativeRows() {
    var mm = window.matchMedia;
    if (!mm) return;
    window.matchMedia = function (q) { return mm.call(window, String(q).trim() === '(pointer: fine)' ? '(pointer: fine) and (max-width: 0px)' : q); };
  }

  function load() {
    if (on) return; on = true;
    vars(); oldOut(); nativeRows();
    link = D.createElement('link'); link.rel = 'stylesheet'; link.href = file('blackfrost.css'); link.id = 'blackfrost-css';
    place(); if (!link.parentNode) D.head.appendChild(link);
    window.addEventListener('hashchange', place); window.addEventListener('popstate', place);
    wrap('pushState'); wrap('replaceState');
    ['blackfrost-login.js', 'blackfrost.js', 'blackfrost-pages.js', 'blackfrost-requests.js'].forEach(function (n) {
      var s = D.createElement('script'); s.src = file(n); s.async = false; D.head.appendChild(s);
    });
  }

  if (B.mode === 'all') { load(); return; }
  var KEY = 'bf-only', was = null;
  try { was = localStorage.getItem(KEY); } catch (x) {}
  if (was === '1') load();
  (function ask() {
    var A = window.ApiClient, u = A && A.getCurrentUserId && A.getCurrentUserId();
    if (!u || !A.accessToken || !A.accessToken()) { setTimeout(ask, 500); return; }
    A.getJSON(A.getUrl('Blackfrost/Active')).then(function (r) {
      var yes = !!(r && r.active);
      try { if (yes) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (x) {}
      if (yes !== on) location.reload();   // from the start: the page is built once, with the right theme
    }, function () {});
  })();
})();
