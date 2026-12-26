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
  var D = document, H = D.documentElement, C = window.__bfCfg = B.cfg || {}, link = null, on = false;
  var src = D.currentScript && D.currentScript.src || '', BASE = src.replace(/\/Blackfrost\/boot\.js.*$/i, '');
  C.tz = B.tz;
  function file(n) { return BASE + '/Blackfrost/theme/' + B.id + '/' + n; }

  /* ---------- settings → CSS variables ---------- */
  var FROST = 'M12 2v20M3.34 7l17.32 10M20.66 7L3.34 17M9 4l3 3 3-3M9 20l3-3 3 3M3.5 10.6l4.1-1.1-1.1-4.1M20.5 13.4l-4.1 1.1 1.1 4.1M20.5 10.6l-4.1-1.1 1.1-4.1M3.5 13.4l4.1 1.1-1.1 4.1';
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function vars() {
    var a = /^#[0-9a-f]{6}$/i.test(C.accent || '') ? C.accent.toLowerCase() : '#f5f5f4', c = rgb(a), st = H.style, logo = 'none';
    var light = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 128;
    st.setProperty('--bf-accent', a);
    st.setProperty('--bf-accent-rgb', c.join(' '));
    st.setProperty('--bf-accent-ink', light ? '#0a0a0b' : '#ffffff');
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
    ['blackfrost-login.js', 'blackfrost.js', 'blackfrost-pages.js'].forEach(function (n) {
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
