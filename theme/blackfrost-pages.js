/* =====================================================================
   BLACKFROST · pages script · v0.2  (Jellyfin 12.4, desktop + TV; phone: search only)
   Loaded by blackfrost-boot.js after blackfrost.js.
   Styling lives in the theme CSS (section 3e).

     · Search: type tabs over the results; recent searches (one line, "Tout
       effacer") and genres when the field is empty
     · Details: technical facts (video / audio / subtitles) under the facts
       column, season switcher on season pages
     · Cards: "Nouveau" badge on anything added in the last 14 days
     · Remembers a few posters for the login wall (blackfrost-login script)
   ===================================================================== */
(function () {
  'use strict';
  if (window.__bfPg) return;
  window.__bfPg = true;
  var CFG = window.__bfCfg || {};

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
  var D = document, NEW_DAYS = 14, RECENT_KEY = 'bf-recent-searches', WALL_KEY = 'bf-wall';
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uid() { return ApiClient.getCurrentUserId(); }
  // words follow the app's display language (<html lang>): French, else English
  var STR = {
    fr: { recent: 'Recherches récentes', remove: 'Retirer', clearAll: 'Tout effacer', clearTip: 'Effacer toutes les recherches récentes',
          genres: 'Parcourir par genre', video: 'Vidéo', audio: 'Audio', subs: 'Sous-titres', unknown: 'Inconnu', seasons: 'Saisons',
          fromFirst: 'D’après le premier épisode' },
    en: { recent: 'Recent searches', remove: 'Remove', clearAll: 'Clear all', clearTip: 'Clear all recent searches',
          genres: 'Browse by genre', video: 'Video', audio: 'Audio', subs: 'Subtitles', unknown: 'Unknown', seasons: 'Seasons',
          fromFirst: 'From the first episode' }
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
  function T(k) { return STR[uiLang()][k] || STR.en[k] || k; }
  function ls(k, v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (x) { return null; }
  }
  var ICON = {
    search: '<svg class="bf-ic" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg>',
    clock: '<svg class="bf-ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    x: '<svg class="bf-ic" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg>',
    trash: '<svg class="bf-ic" viewBox="0 0 24 24"><path d="M5 7h14M10 7V5.5h4V7M7 7l.8 11.2a1 1 0 0 0 1 .8h6.4a1 1 0 0 0 1-.8L17 7M10.5 10.5v5M13.5 10.5v5"/></svg>'
  };

  /* =================== SEARCH =================== */
  var sx = null, sxQuery = null, sxFilter = 'all', sxTimer = 0, genres = null;
  function searchPage() { if (/^#\/search\?(?:.*&)?bf=/.test(location.hash)) return null; return D.querySelector('.page:not(.hide) #searchTextInput') ? D.querySelector('.page:not(.hide) #searchTextInput').closest('.page') : null; }
  function query() { var i = D.querySelector('.page:not(.hide) #searchTextInput'); return i ? i.value.trim() : ''; }
  function setQuery(q) {
    var i = D.querySelector('.page:not(.hide) #searchTextInput'); if (!i) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, q);
    i.dispatchEvent(new Event('input', { bubbles: true })); i.focus();
  }
  function remember(q) {
    if (!q || q.length < 2) return;
    var list = (ls(RECENT_KEY) || []).filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); });
    list.unshift(q); ls(RECENT_KEY, list.slice(0, 8));
  }
  function searchTick() {
    var pg = searchPage();
    if (!pg) { sx = null; return; }
    var fields = pg.querySelector('.searchFields');
    if (!fields) return;
    if (!sx || !pg.contains(sx)) {
      sx = el('div', 'bf-sx');
      fields.parentNode.insertBefore(sx, fields.nextSibling);
      sxQuery = null;
      sx.addEventListener('click', function (e) {
        var t = e.target.closest('[data-q],[data-del],[data-f],[data-clear]'); if (!t) return;
        e.preventDefault();
        if (t.hasAttribute('data-clear')) { ls(RECENT_KEY, []); sxQuery = null; return searchTick(); }
        if (t.hasAttribute('data-del')) { ls(RECENT_KEY, (ls(RECENT_KEY) || []).filter(function (x) { return x !== t.getAttribute('data-del'); })); sxQuery = null; return searchTick(); }
        if (t.hasAttribute('data-q')) return setQuery(t.getAttribute('data-q'));
        sxFilter = t.getAttribute('data-f'); applyFilter();
      });
    }
    var q = query();
    if (q !== sxQuery) {
      sxQuery = q; sxFilter = 'all';
      clearTimeout(sxTimer);
      if (q) sxTimer = setTimeout(function () { remember(q); }, 1500);
      sx.innerHTML = '';
      sx.classList.toggle('q', !!q);
      if (!q) renderEmpty(); else sx.innerHTML = '<div class="bf-sx-tabs"></div>';
    }
    if (q) { renderTabs(); applyFilter(); }
  }
  function renderEmpty() {
    var recent = ls(RECENT_KEY) || [], h = '';
    if (recent.length) {
      h += '<section class="bf-sx-block"><p class="bf-sx-h">' + T('recent') + '</p><div class="bf-chips">';
      recent.forEach(function (q) {
        h += '<span class="bf-chip bf-chip-recent"><a href="#" data-q="' + esc(q) + '">' + ICON.clock + esc(q) + '</a>' +
             '<button type="button" data-del="' + esc(q) + '" aria-label="' + T('remove') + '">' + ICON.x + '</button></span>';
      });
      h += '<button type="button" class="bf-chip bf-clear" data-clear title="' + T('clearTip') + '">' + ICON.trash + T('clearAll') + '</button>';
      h += '</div></section>';
    }
    h += '<section class="bf-sx-block"><p class="bf-sx-h">' + T('genres') + '</p><div class="bf-chips bf-genres"></div></section>';
    sx.innerHTML = h;
    fitRecent();
    // widths change once the theme's fonts are in: measure again then
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(fitRecent);
    var box = sx.querySelector('.bf-genres');
    function paint() {
      box.innerHTML = genres.slice(0, 28).map(function (g) {
        return '<a class="bf-chip" href="#/list?genreId=' + g.Id + '&serverId=' + (g.ServerId || ApiClient.serverId()) + '">' + esc(g.Name) + '</a>';
      }).join('');
    }
    if (genres) return paint();
    ApiClient.getGenres(uid(), { IncludeItemTypes: 'Movie,Series', Recursive: true, SortBy: 'SortName' }).then(function (r) {
      genres = (r && r.Items) || []; if (D.contains(box)) paint();
    });
  }
  function resultSections() {
    var pg = searchPage(); if (!pg) return [];
    return [].slice.call(pg.querySelectorAll('.searchResults > .verticalSection'));
  }
  function sectionName(s) { var h = s.querySelector('.sectionTitle'); return h ? h.textContent.trim() : ''; }
  function renderTabs() {
    var tabs = sx.querySelector('.bf-sx-tabs'); if (!tabs) return;
    var names = resultSections().filter(function (s) { return s.querySelector('.card'); }).map(sectionName);
    var sig = names.join('|');
    if (tabs.getAttribute('data-sig') === sig) return;
    tabs.setAttribute('data-sig', sig);
    tabs.innerHTML = names.length ? ['<button type="button" data-f="all">Tout</button>'].concat(names.map(function (n) {
      return '<button type="button" data-f="' + esc(n) + '">' + esc(n) + '</button>';
    })).join('') : '';
  }
  function applyFilter() {
    sx.querySelectorAll('.bf-sx-tabs [data-f]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-f') === sxFilter); });
    resultSections().forEach(function (s) { s.style.display = (sxFilter === 'all' || sectionName(s) === sxFilter) ? '' : 'none'; });
  }
  /* recent searches stay on one line: the oldest are hidden (not forgotten) until the row, "Tout effacer"
     included, fits; a wider window shows them again (8 are kept) */
  function fitRecent() {
    var row = sx && sx.querySelector('.bf-chip-recent') && sx.querySelector('.bf-chip-recent').parentNode;
    if (!row) return;
    var chips = [].slice.call(row.querySelectorAll('.bf-chip-recent')), clear = row.querySelector('.bf-clear');
    chips.forEach(function (c) { c.style.display = ''; });
    for (var i = chips.length - 1; i > 0 && clear.offsetTop > chips[0].offsetTop; i--) chips[i].style.display = 'none';
  }
  var fitT = 0;
  window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(fitRecent, 120); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'searchTextInput') remember(e.target.value.trim()); }, true);

  /* =================== DETAILS =================== */
  function detailId() { var m = location.hash.match(/^#\/details\?(?:.*&)?id=([0-9a-f]{32})/i); return m ? m[1] : null; }
  function resLabel(w) { return w >= 3800 ? '4K' : w >= 2500 ? '1440p' : w >= 1900 ? '1080p' : w >= 1260 ? '720p' : w ? 'SD' : ''; }
  // an audio track's language, named in the app's language (ISO 639-2 codes as Jellyfin stores them)
  var ISO2 = { fre: 'fr', fra: 'fr', eng: 'en', jpn: 'ja', spa: 'es', ger: 'de', deu: 'de', ita: 'it', kor: 'ko', chi: 'zh', zho: 'zh',
               por: 'pt', rus: 'ru', dut: 'nl', nld: 'nl', swe: 'sv', dan: 'da', nor: 'no', fin: 'fi', pol: 'pl', tur: 'tr', ara: 'ar',
               hin: 'hi', tha: 'th', heb: 'he', gre: 'el', ell: 'el', hun: 'hu', cze: 'cs', ces: 'cs', ukr: 'uk', vie: 'vi', ind: 'id' };
  var NAMES = {
    fr: { fr: 'Français', en: 'Anglais', ja: 'Japonais', es: 'Espagnol', de: 'Allemand', it: 'Italien', ko: 'Coréen', zh: 'Chinois', pt: 'Portugais', ru: 'Russe' },
    en: { fr: 'French', en: 'English', ja: 'Japanese', es: 'Spanish', de: 'German', it: 'Italian', ko: 'Korean', zh: 'Chinese', pt: 'Portuguese', ru: 'Russian' }
  };
  function langName(code) {
    var c = (code || '').toLowerCase(), two = ISO2[c] || (c.length === 2 ? c : null), l = uiLang(), name = null;
    if (two && window.Intl && Intl.DisplayNames) {
      try { name = new Intl.DisplayNames([l], { type: 'language' }).of(two); } catch (e) { name = null; }
      if (name && name !== two) return name.charAt(0).toUpperCase() + name.slice(1);
    }
    return (two && NAMES[l][two]) || (code ? code.toUpperCase() : '');
  }
  function techRows(it) {
    var src = it.MediaSources && it.MediaSources[0]; if (!src) return null;
    var st = src.MediaStreams || [], v = st.filter(function (s) { return s.Type === 'Video'; })[0];
    var rows = [];
    if (v) {
      var hdr = v.VideoRangeType && v.VideoRangeType !== 'SDR' ? v.VideoRangeType.replace('HDR10Plus', 'HDR10+').replace('DOVI', 'Dolby Vision ').replace('WithHDR10', '· HDR10').replace(/\s+$/, '') : '';
      rows.push(['video', [resLabel(v.Width), hdr, (v.Codec || '').toUpperCase()].filter(Boolean)]);
    }
    var seen = {}, au = [];
    st.filter(function (s) { return s.Type === 'Audio'; }).forEach(function (a) {
      var k = langName(a.Language) + (a.ChannelLayout ? ' ' + a.ChannelLayout.replace('stereo', '2.0') : '');
      if (!seen[k]) { seen[k] = 1; au.push(k.trim() || T('unknown')); }
    });
    if (au.length) rows.push(['audio', au.slice(0, 4)]);
    var subs = {};
    st.filter(function (s) { return s.Type === 'Subtitle'; }).forEach(function (s) { subs[(s.Language || '?').slice(0, 2).toUpperCase()] = 1; });
    if (Object.keys(subs).length) rows.push(['subs', [Object.keys(subs).slice(0, 8).join(', ')]]);
    return rows;
  }
  function paintTech(section, rows, note) {
    var old = section.querySelector('.bf-tech'); if (old) old.remove();
    if (!rows || !rows.length) return;
    var box = el('div', 'bf-tech');
    box.innerHTML = rows.map(function (r) {
      return '<div class="bf-tech-r"><span class="bf-tech-k">' + T(r[0]) + '</span><span class="bf-tech-v">' +
        r[1].map(function (x, i) { return r[0] === 'video' && i < 2 ? '<b>' + esc(x) + '</b>' : '<span>' + esc(x) + '</span>'; }).join('') + '</span></div>';
    }).join('') + (note ? '<p class="bf-tech-n">' + esc(note) + '</p>' : '');
    section.appendChild(box);
  }
  var seasonBusy = {};
  function seasonStrip(page, it) {
    var host = page.querySelector('#listChildrenCollapsible');
    if (!host || page.querySelector('.bf-seasons') || seasonBusy[it.Id]) return;
    seasonBusy[it.Id] = 1;
    ApiClient.getSeasons(it.SeriesId, { userId: uid() }).then(function (r) {
      delete seasonBusy[it.Id];
      var list = (r && r.Items) || []; if (list.length < 2 || page.querySelector('.bf-seasons')) return;
      // many seasons: a "Saisons" label and numbered chips on one line (full names as tooltips)
      var many = list.length > 8;
      var nav = el('nav', 'bf-seasons' + (many ? ' bf-seasons-many' : ''));
      nav.innerHTML = (many ? '<span class="bf-sn-lbl">' + T('seasons') + '</span>' : '') + list.map(function (s) {
        var ud = s.UserData || {}, n = s.IndexNumber;
        var label = many ? (n === 0 ? 'Sp' : (n != null ? String(n) : s.Name)) : s.Name;
        return '<a href="#/details?id=' + s.Id + '&serverId=' + (s.ServerId || '') + '" class="' + (s.Id === it.Id ? 'on' : '') + (ud.Played ? ' done' : '') +
               '" title="' + esc(s.Name) + '">' + esc(label) + '</a>';
      }).join('');
      host.parentNode.insertBefore(nav, host);
    });
  }
  var techCache = {};
  function detailTick() {
    var id = detailId(), page = D.querySelector('#itemDetailPage:not(.hide)');
    if (!id || !page) return;
    if (page.__bfTypeId !== id) { page.__bfTypeId = id; page.removeAttribute('data-bf-type'); }   // page node can be reused
    var section = page.querySelector('.detailPagePrimaryContent .detailSection');
    if (!section || !section.querySelector('.itemDetailsGroup')) return;
    var c = techCache[id];
    if (c === 'pending') return;
    if (c) {   // Jellyfin re-renders the page now and then: put our blocks back
      if (page.getAttribute('data-bf-type') !== c.type) page.setAttribute('data-bf-type', c.type || '');
      if (c.rows && !section.querySelector('.bf-tech')) paintTech(section, c.rows, c.note);
      if (c.season) seasonStrip(page, c.season);
      return;
    }
    techCache[id] = 'pending';
    ApiClient.getItem(uid(), id).then(function (it) {
      var done = function (rows, note) { techCache[id] = { rows: rows, note: note, type: it.Type, season: it.Type === 'Season' ? it : null }; detailTick(); };
      if (it.MediaSources) return done(techRows(it));
      if (it.Type === 'Series' || it.Type === 'Season') {
        return ApiClient.getItems(uid(), { ParentId: it.Id, IncludeItemTypes: 'Episode', Recursive: true, Limit: 1, Fields: 'MediaSources' }).then(function (r) {
          var ep = r && r.Items && r.Items[0];
          done(ep ? techRows(ep) : null, T('fromFirst'));
        }, function () { done(null); });
      }
      done(null);
    }, function () { delete techCache[id]; });
  }

  /* =================== "NOUVEAU" BADGES =================== */
  var dates = {}, pending = {}, badgeTimer = 0;
  function badgeTick() {
    if (CFG.badge === false) return;
    var cut = Date.now() - NEW_DAYS * 864e5, ask = [];
    var pg = D.querySelector('.page:not(.hide)');   // the visible page only (hidden cached pages are skipped)
    if (!pg) return;
    pg.querySelectorAll('.card[data-id]:not([data-bf-seen])').forEach(function (c) {
      var t = c.getAttribute('data-type');
      if (!/^(Movie|Series|Episode|BoxSet)$/.test(t || '')) { c.setAttribute('data-bf-seen', '1'); return; }
      var id = c.getAttribute('data-id');
      if (dates[id] !== undefined) { c.setAttribute('data-bf-seen', '1'); if (dates[id] > cut) c.setAttribute('data-bf-new', ''); }
      else if (!pending[id]) { pending[id] = 1; ask.push(id); }
    });
    for (var i = 0; i < ask.length; i += 60) fetchDates(ask.slice(i, i + 60));
  }
  function fetchDates(ids) {
    ApiClient.getItems(uid(), { Ids: ids.join(','), Fields: 'DateCreated', EnableImages: false, EnableUserData: false }).then(function (r) {
      ((r && r.Items) || []).forEach(function (it) { dates[it.Id] = it.DateCreated ? Date.parse(it.DateCreated) : 0; });
      ids.forEach(function (x) { if (dates[x] === undefined) dates[x] = 0; delete pending[x]; });
      clearTimeout(badgeTimer); badgeTimer = setTimeout(badgeTick, 30);
    }, function () { ids.forEach(function (x) { dates[x] = 0; delete pending[x]; }); });
  }

  /* =================== LOGIN WALL MEMORY =================== */
  function rememberWall() {
    var w = ls(WALL_KEY);
    if (w && w.t && Date.now() - w.t < 864e5 * 3) return;
    ApiClient.getItems(uid(), { SortBy: 'Random', IncludeItemTypes: 'Movie,Series', Recursive: true, ImageTypes: 'Primary', Limit: 30, EnableUserData: false }).then(function (r) {
      var list = ((r && r.Items) || []).filter(function (it) { return it.ImageTags && it.ImageTags.Primary; }).map(function (it) {
        return 'Items/' + it.Id + '/Images/Primary?maxWidth=280&quality=80&tag=' + it.ImageTags.Primary;
      });
      if (list.length >= 12) ls(WALL_KEY, { t: Date.now(), base: ApiClient.serverAddress(), imgs: list });
    });
  }

  /* =================== LOOP =================== */
  function tick() {
    var H = D.documentElement;
    if (H.classList.contains('bf-playing')) return;
    // phone: only the search page's empty state (recent searches + genres); the rest is desktop / TV
    if (H.classList.contains('layout-mobile')) { try { searchTick(); } catch (e) { console.warn('[bf] search', e); } return; }
    if (!H.classList.contains('layout-desktop')) return;
    try { searchTick(); } catch (e) { console.warn('[bf] search', e); }
    try { detailTick(); } catch (e) { console.warn('[bf] detail', e); }
    try { badgeTick(); } catch (e) { console.warn('[bf] badges', e); }
  }
  function boot() {
    if (!window.ApiClient || !ApiClient.getCurrentUserId || !ApiClient.getCurrentUserId()) return setTimeout(boot, 500);
    bfWatch(tick);
    window.addEventListener('hashchange', function () { setTimeout(tick, 80); });
    D.addEventListener('input', function (e) { if (e.target && e.target.id === 'searchTextInput') setTimeout(tick, 60); }, true);
    tick();
    setTimeout(rememberWall, 5000);
  }
  boot();
})();
