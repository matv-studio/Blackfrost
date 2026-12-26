#!/usr/bin/env python3
"""End-to-end tests on a throwaway Jellyfin 12.4 with the plugin and a small library.

  BLACKFROST_SOURCE=http://localhost:8099 <start jellyfin>
  tests/e2e.py <admin> <other user> <file with the password of both> [folder for screenshots]
"""
import hashlib, http.server, json, pathlib, shutil, sys, tempfile, threading, urllib.request
from playwright.sync_api import sync_playwright

ADMIN, OTHER, PWF = sys.argv[1:4]
SHOTS = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else None
PW = pathlib.Path(PWF).read_text().strip()
URL = "http://localhost:8096"
THEME = pathlib.Path(__file__).resolve().parent.parent / "theme"
V = json.loads((THEME / "theme.json").read_text())["version"]
bad = []
notes = []   # refused requests, printed with a failure


def ok(name, cond, info=""):
    print(("  ok   " if cond else "  FAIL ") + name + ("" if cond else "  " + str(info)))
    if not cond:
        bad.append(name)
        print("       last refused requests:", notes[-6:])


# ---- a stand-in for GitHub: /commit, then /<commit>/theme/<file>
SRC = pathlib.Path(tempfile.mkdtemp())


def publish(version, broken=False, plugin="1.0.0.0"):
    d = SRC / "theme"
    shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(THEME, d)
    css = d / "blackfrost.css"
    css.write_text(css.read_text() + "\n:root { --bf-test: '%s'; }\n" % version)
    files = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in d.iterdir() if p.name != "theme.json"}
    if broken:
        files["blackfrost.js"] = "0" * 64
    (d / "theme.json").write_text(json.dumps({"version": version, "date": "2026-12-27", "minPlugin": plugin, "files": files}))


class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        p = SRC / self.path.split("/", 2)[2] if self.path.count("/") > 1 else None
        body = b"a" * 40 if self.path == "/commit" else p.read_bytes() if p and p.is_file() else None
        self.send_response(200 if body is not None else 404)
        self.end_headers()
        self.wfile.write(body or b"")

    def log_message(self, *a):
        pass


threading.Thread(target=http.server.ThreadingHTTPServer(("localhost", 8099), H).serve_forever, daemon=True).start()


def sign_in(p, user, layout="desktop", size=(1280, 900), dpr=1, ua=None, still=False):
    b = p.chromium.launch(args=["--no-sandbox"], ignore_default_args=["--hide-scrollbars"])
    c = b.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=dpr, locale="fr-FR", user_agent=ua, reduced_motion="reduce" if still else "no-preference")
    c.add_init_script("localStorage.setItem('layout','%s')" % layout)
    g = c.new_page()
    g.errs = []
    # Jellyfin's own: it does not catch the refusal of its capabilities report (seen after a server restart)
    own = lambda e: str(e) == "Response" and any("Sessions/Capabilities" in n for n in notes)
    g.on("pageerror", lambda e: own(e) or g.errs.append(str(e)[:200]))
    g.on("response", lambda r: r.status >= 400 and notes.append("%d %s" % (r.status, r.url[-100:])))
    g.goto(URL + "/web/index.html#/login")
    g.wait_for_timeout(5000)
    g.evaluate("()=>{var m=document.querySelector('.btnManual');if(m&&m.offsetParent)m.click()}")
    g.wait_for_timeout(500)
    g.fill("#txtManualName", user)
    g.fill("#txtManualPassword", PW)
    g.click(".manualLoginForm button[type=submit]")
    g.wait_for_timeout(5000)
    g.evaluate("localStorage.setItem(ApiClient.getCurrentUserId()+'-language','fr')")
    reload(g)
    return b, g


def reload(g, ms=7000):
    g.goto(URL + "/web/index.html#/home")
    g.reload()
    g.wait_for_timeout(ms)


def settings(g):
    g.goto(URL + "/web/index.html#/configurationpage?name=Blackfrost")
    g.wait_for_selector(".bfs", timeout=15000)
    g.wait_for_timeout(1200)


def tab(g, t):
    g.click('.bfs [data-tab="%s"]' % t)
    g.wait_for_timeout(500)


def save(g):
    g.click('.bfs [data-act="save"]')
    g.wait_for_timeout(2500)   # the page loads again when what clients show has changed
    g.wait_for_selector(".bfs", timeout=15000)
    g.wait_for_timeout(1500)


def shot(g, n):
    if SHOTS:
        g.wait_for_timeout(300)
        g.screenshot(path=str(SHOTS / (n + ".png")))


VAR = "n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()"
themed = "()=>document.documentElement.classList.contains('bf-js')"
tabs = "()=>[...document.querySelectorAll('#bf-cap .bf-tab')].map(a=>a.textContent.trim()||a.title)"
rail = "()=>[...document.querySelectorAll('.bf-rail .bf-slot')].map(a=>a.getAttribute('aria-label'))"

with sync_playwright() as p:
    print("settings page, theme off")
    b, g = sign_in(p, ADMIN)
    g.evaluate("()=>ApiClient.ajax({type:'POST',url:ApiClient.getUrl('Blackfrost/Theme'),contentType:'application/json',data:JSON.stringify({mode:'off',settings:{},autoUpdate:true})})")
    reload(g)
    ok("off: Jellyfin as it is", not g.evaluate(themed) and g.evaluate("()=>!window.__bfBooted"))
    settings(g)
    ok("page drawn", g.locator(".bfs nav button").count() == 5)
    ok("save is off until a change", g.locator('.bfs [data-act="save"]').is_disabled())
    shot(g, "1-apparence")

    print("only me")
    g.click('.bfs [data-mode="me"]')
    save(g)
    ok("saving loads the page again, with the theme", g.evaluate("()=>!!window.__bfBooted && performance.getEntriesByType('navigation')[0].type==='reload'") and g.locator(".bfs").count() == 1)
    ok("saved", g.locator('.bfs [data-act="save"]').inner_text() == "Enregistré", g.locator('.bfs [data-act="save"]').inner_text())
    reload(g, 9000)
    ok("me: the admin has the theme", g.evaluate(themed), g.errs)
    ok("no script error", not g.errs, g.errs)
    b2, g2 = sign_in(p, OTHER)
    ok("me: the other user has not", not g2.evaluate(themed))
    b2.close()

    print("behind a proxy that keeps .js files for hours")
    tag = "()=>fetch('index.html',{cache:'no-store'}).then(r=>r.text()).then(t=>(t.match(/boot[.]js[?]v=[0-9a-f]+/)||[''])[0])"
    v1 = g.evaluate(tag)
    settings(g)
    g.evaluate("()=>{var r=document.querySelector('.bfs [data-k=radius]');r.value=9;r.dispatchEvent(new Event('input',{bubbles:true}))}")
    save(g)
    v2 = g.evaluate(tag)
    ok("a saved setting changes the loader's address", v1 and v2 and v1 != v2, (v1, v2))
    ok("same settings, same address", g.evaluate(tag) == v2)

    print("settings reach the theme")
    settings(g)
    ok("dashboard keeps Jellyfin's look", g.evaluate(VAR, "--bf-k") == "")
    cdp = g.context.new_cdp_session(g)
    cdp.send("Network.enable")
    cdp.send("Network.setCacheDisabled", {"cacheDisabled": True})
    g.reload()
    g.wait_for_timeout(6000)
    ok("dashboard opened first, nothing in the cache: Jellyfin's look", g.evaluate(VAR, "--bf-k") == "")
    g.goto(URL + "/web/index.html#/home")
    g.wait_for_timeout(4000)
    ok("then Home: the theme", g.evaluate(VAR, "--bf-k") != "")
    cdp.send("Network.setCacheDisabled", {"cacheDisabled": False})
    settings(g)
    g.fill('.bfs [data-k="name"]', "Ciné <b>")
    ok("the caret stays in the field", g.evaluate("()=>document.activeElement.getAttribute('data-k')") == "name")
    g.click('.bfs [data-act="wheel"]')
    w = g.locator(".bfs .wheel").bounding_box()
    g.mouse.move(w["x"] + w["width"] / 2, w["y"] + w["height"] / 2)
    g.mouse.down()
    g.mouse.move(w["x"] + w["width"] / 2, w["y"] + 2, steps=6)
    g.mouse.up()
    red = g.input_value('.bfs [data-act="hex"]')
    ok("wheel: top is red", int(red[1:3], 16) > 220 and int(red[3:5], 16) < 20, red)
    g.fill('.bfs [data-act="hex"]', "#123a8c")
    ok("code moves the knob", g.evaluate("()=>parseFloat(document.querySelector('.bfs .wheel i').style.left)") < 50)
    g.evaluate("()=>{var r=document.querySelector('.bfs [data-k=radius]');r.value=4;r.dispatchEvent(new Event('input',{bubbles:true}))}")
    g.click('.bfs [data-sw="bars"]')
    ok("play button: bottom left unless asked", g.input_value('.bfs [data-k="play"]') == "corner")
    shot(g, "2-roue")
    tab(g, "nav")
    libs = g.evaluate("()=>[...document.querySelectorAll('.bfs .main>div:first-child .r>span')].map(x=>x.textContent)")
    movie = next(i for i, l in enumerate(libs) if l not in ("Accueil", "Favoris", "Recherche", "Heure"))
    g.click('.bfs [data-bar="top:%d"]' % movie)
    g.click('.bfs [data-move="top:%d:-1"]' % movie)
    g.click('.bfs [data-bar="top:0"]')
    g.click('.bfs [data-move="side:1:-1"]')
    shot(g, "3-navigation")
    tab(g, "home")
    g.click('.bfs [data-sw="badge"]')
    g.click('.bfs [data-sw="back"]')
    g.select_option('.bfs [data-k="featured"]', "random")
    shot(g, "4-accueil")
    save(g)
    reload(g, 9000)
    ok("accent", g.evaluate(VAR, "--bf-accent") == "#123a8c" and g.evaluate(VAR, "--bf-accent-ink") == "#ffffff")
    ok("corners", g.evaluate(VAR, "--bf-r-card") == "4px")
    round_ = "()=>[...new Set([...document.querySelectorAll('.homeSectionsContainer .card .cardScalable')].map(c=>(c.closest('.overflowBackdropCard')?'wide ':'tall ')+getComputedStyle(c).borderTopLeftRadius))].sort()"
    ok("corners on tall and wide cards", g.evaluate(round_) == ["tall 4px", "wide 4.5px"], g.evaluate(round_))
    ok("scroll bars hidden", g.evaluate("()=>document.documentElement.classList.contains('bf-nobars')"))
    t = g.evaluate(tabs)
    ok("top bar: library shown, before Favorites, Home gone", t[0] == libs[movie] and t[1] == "Favoris" and "Accueil" not in t, t)
    r = g.evaluate(rail)
    ok("side bar order", r[1] == "Accueil" and r[-1] == "Menu", r)
    ok("four or fewer: words kept", g.evaluate("()=>[...document.querySelectorAll('#bf-cap .bf-tab:not(.bf-tab-ic)')].length") == len(t) - 1, t)
    row = """()=>{var s=[...document.querySelectorAll('.homeSectionsContainer .emby-scroller')].filter(e=>e.offsetHeight).pop(),l=s.querySelector('.scrollSlider');
      if(!s.dataset.many){s.dataset.many=1;for(var i=0;i<14;i++)l.appendChild(l.querySelector('.card').cloneNode(true))}
      s.scrollIntoView({block:'center'});window.dispatchEvent(new Event('resize'));var c=[...l.querySelectorAll('.card')],b=s.previousElementSibling;
      return {x:Math.round(s.scrollLeft),w:Math.round(c[1].getBoundingClientRect().left-c[0].getBoundingClientRect().left),bar:s.offsetHeight-s.clientHeight,arrows:b.classList.contains('bf-sbs')&&b.offsetHeight>0,jellyfin:document.querySelectorAll('.emby-scrollbuttons:not(.bf-sbs)').length}}"""
    g.evaluate(row)
    g.wait_for_timeout(500)
    r0 = g.evaluate(row)
    ok("bars hidden: our arrows, no bar", r0["arrows"] and r0["bar"] == 0 and r0["jellyfin"] == 0, r0)
    arrow = g.locator(".homeSectionsContainer .bf-sbs:visible").last.locator("button")
    arrow.nth(1).click()
    g.wait_for_timeout(1000)
    ok("one click, one title", abs(g.evaluate(row)["x"] - r0["w"]) <= 1, (g.evaluate(row), r0))
    for _ in range(3):
        arrow.nth(1).click()
    g.wait_for_timeout(1300)
    ok("three quick clicks, three more", abs(g.evaluate(row)["x"] - 4 * r0["w"]) <= 2, (g.evaluate(row), r0))
    arrow.nth(0).click()
    g.wait_for_timeout(1000)
    ok("back by one", abs(g.evaluate(row)["x"] - 3 * r0["w"]) <= 2, (g.evaluate(row), r0))
    shot(g, "5b-fleches")
    x, y0 = g.evaluate(row)["x"], g.evaluate("()=>scrollY")
    g.mouse.move(640, 450)
    g.mouse.wheel(0, -200)
    g.wait_for_timeout(900)
    y1, x1 = g.evaluate("()=>scrollY"), g.evaluate("()=>Math.round([...document.querySelectorAll('.homeSectionsContainer .emby-scroller')].filter(e=>e.offsetHeight).pop().scrollLeft)")
    ok("the wheel over a row scrolls the page, not the row", y1 < y0 and abs(x1 - x) <= 1, (y0, y1, x, x1))
    g.evaluate(row)
    g.wait_for_timeout(400)
    play = """()=>{var c=[...document.querySelectorAll('.homeSectionsContainer .card')].filter(c=>{var r=c.getBoundingClientRect();return r.top>90&&r.bottom<innerHeight&&r.left>90&&r.right<innerWidth})[0],s=c.querySelector('.cardScalable').getBoundingClientRect(),p=c.querySelector('.cardOverlayFab-primary').getBoundingClientRect(),b=c.querySelector('.cardOverlayButton-br .cardOverlayButton').getBoundingClientRect();
      return {left:Math.round(p.left-s.left),line:Math.round((p.bottom-b.bottom)*10)/10,size:[Math.round(p.width),Math.round(b.width)],mid:Math.round(p.left+p.width/2-s.left-s.width/2),at:[c.getBoundingClientRect().left+40,c.getBoundingClientRect().top+60]}}"""
    q = g.evaluate(play)
    ok("play: bottom left, level with the others, half as big again", 0 < q["left"] < 14 and abs(q["line"]) <= 0.5 and abs(q["size"][0] - 1.5 * q["size"][1]) <= 1, q)
    g.mouse.move(*q["at"])
    g.wait_for_timeout(800)
    shot(g, "5d-lecture")
    g.evaluate("()=>document.documentElement.classList.remove('bf-playcorner')")
    q = g.evaluate(play)
    ok("play: centre", abs(q["mid"]) <= 1 and q["size"][0] > 1.5 * q["size"][1], q)
    g.evaluate("()=>document.documentElement.classList.add('bf-playcorner')")
    ok("a browser keeps its effects", g.evaluate("()=>!document.documentElement.classList.contains('bf-flat')"))
    # the title of the billboard: whole while there is room, clear of the top bar, cut only at the end
    title = """t=>{var h=document.querySelector('.bf-title');window.scrollTo(0,0);h.textContent=t;window.dispatchEvent(new Event('resize'));return new Promise(r=>setTimeout(()=>{
      var c=document.querySelector('.bf-cap').getBoundingClientRect(),b=h.getBoundingClientRect();r({cut:h.scrollHeight-h.clientHeight,lines:Math.round(h.clientHeight/parseFloat(getComputedStyle(h).lineHeight)),gap:Math.round(document.querySelector('.bf-hero-in').getBoundingClientRect().top-c.bottom)})},600))}"""
    wide = g.evaluate("""()=>{var h=document.querySelector('.bf-title');h.textContent='Un titre assez long pour remplir toute la ligne du panneau';var r=document.createRange();r.selectNodeContents(h);return [r.getBoundingClientRect().right/innerWidth,h.getBoundingClientRect().right/innerWidth]}""")
    ok("billboard title: lines run up to 65 % of the window", 0.5 < wide[0] <= 0.652 and abs(wide[1] - 0.65) < 0.005, wide)
    for name, text, whole in (("four lines", "Une très longue histoire du cinéma racontée par ses propres personnages en plusieurs actes, avec une fin heureuse", True), ("no room", "Un titre sans fin " * 40, False)):
        t = g.evaluate(title, text)
        ok("billboard title, " + name, t["gap"] >= 10 and t["lines"] >= 3 and (t["cut"] <= 1) == whole, t)
        shot(g, "5f-titre-" + ("entier" if whole else "coupe"))
    g.evaluate(row)
    g.evaluate("()=>{localStorage.setItem('bf-prefs',JSON.stringify({bars:true}));window.dispatchEvent(new Event('resize'));document.body.appendChild(document.createElement('i'))}")
    g.wait_for_timeout(700)
    r1 = g.evaluate(row)
    ok("bars shown: a bar, no arrows", r1["bar"] > 0 and not r1["arrows"], r1)
    shot(g, "5c-barre")
    g.evaluate("()=>localStorage.removeItem('bf-prefs')")
    ok("no New label", g.locator("[data-bf-new]").count() == 0)
    ok("random title", g.evaluate("()=>document.querySelector('.bf-kick').textContent").lower() == "à découvrir", g.evaluate("()=>document.querySelector('.bf-kick').textContent"))
    g.click(".bf-rail .bf-slot:last-child")
    g.wait_for_timeout(700)
    ok("name shown as text", g.inner_text(".bf-wm") == "Ciné <b>", g.inner_text(".bf-wm"))
    shot(g, "5-theme-regle")
    ok("no script error", not g.errs, g.errs)

    print("Jellyfin Desktop: reduced effects")
    # the name the app really gives (SystemComponent::getUserAgent), not a class set by the test
    b9, d = sign_in(p, ADMIN, ua="JellyfinDesktop/2.1.0-pre2 (Winnt; x86_64) Chrome/130.0.0.0")
    ok("the effects are on by default, even where the former setting was saved", d.evaluate("()=>{localStorage.setItem('bf-prefs',JSON.stringify({flat:true}));return !document.documentElement.classList.contains('bf-flat')}"))
    reload(d, 8000)
    ok("and stay on", d.evaluate("()=>!document.documentElement.classList.contains('bf-flat')&&document.documentElement.classList.contains('bf-app')"))
    d.evaluate("()=>localStorage.setItem('bf-prefs',JSON.stringify({calm:true}))")
    reload(d, 8000)
    ok("recognised", d.evaluate("()=>['bf-flat','bf-app','bf-lite'].every(c=>document.documentElement.classList.contains(c))"), d.evaluate("()=>document.documentElement.className"))
    d.locator(".homeSectionsContainer .card:visible").last.scroll_into_view_if_needed()
    d.locator(".homeSectionsContainer .card:visible").last.hover()
    d.wait_for_timeout(200)
    fx = d.evaluate("""()=>{var c=document.querySelector('.card:hover'),s=getComputedStyle(c.querySelector('.cardScalable'));
      var slow=[...document.querySelectorAll('*')].filter(e=>!/spinner|Progress/.test(e.getAttribute('class')||'')&&[null,'::before','::after'].some(p=>{var s=getComputedStyle(e,p);return [s.transitionDuration,s.animationDuration].some(x=>x.split(', ').some(v=>parseFloat(v)>.001))||s.backdropFilter!=='none'})).map(e=>e.className);
      return {zoom:s.transform,dim:[...c.parentNode.children].filter(x=>getComputedStyle(x).opacity!=='1').length,slow:slow.slice(0,5),run:document.getAnimations().filter(a=>a.playState==='running').length}}""")
    ok("no zoom, no fade, nothing that lasts", fx["zoom"] == "none" and fx["dim"] == 0 and not fx["slow"] and fx["run"] == 0, fx)
    lit = d.evaluate("()=>{var i=document.createElement('i');i.style.color='var(--bf-accent)';document.body.appendChild(i);var a=getComputedStyle(i).color;i.remove();return [a,getComputedStyle(document.querySelector('.card:hover .cardScalable')).boxShadow]}")
    ok("a 1 px line and a backlight in the accent colour", lit[0] + " 0px 0px 0px 1px" in lit[1] and lit[1].count(lit[0][4:-1]) == 3, lit)
    shot(d, "5e-sans-effets")
    d.evaluate(row)
    d.wait_for_timeout(500)
    r2 = d.evaluate(row)
    d.locator(".homeSectionsContainer .bf-sbs:visible").last.locator("button").nth(1).click(timeout=5000)
    d.wait_for_timeout(1000)
    ok("the arrows stay above the backlight's room", abs(d.evaluate(row)["x"] - r2["w"]) <= 1, (d.evaluate(row), r2))
    d.click(".bf-rail .bf-slot:last-child")
    d.wait_for_timeout(400)
    ok("the menu opens and closes", d.locator(".bf-panel:visible").count() == 1)
    d.keyboard.press("Escape")
    d.wait_for_timeout(400)
    d.locator(".homeSectionsContainer .card:visible").last.hover()
    d.locator(".card:hover .cardOverlayButton-br button").last.click()
    d.wait_for_timeout(700)
    edge = d.evaluate("""()=>{var m=document.querySelector('.actionSheet').getBoundingClientRect();return [...document.querySelectorAll('.actionSheetMenuItem')].filter(e=>{var r=e.getBoundingClientRect();return r.left-m.left<4||m.right-r.right<4||parseFloat(getComputedStyle(e).borderRadius)<8}).length}""")
    ok("menu rows stay clear of its edges, rounded", edge == 0, edge)
    ok("a card's menu opens", d.locator(".actionSheet:visible, .MuiMenu-paper:visible").count() >= 1)
    d.mouse.click(640, 80)   # Jellyfin's own menus do not close with Escape, with or without the effects
    d.wait_for_timeout(700)
    ok("and closes", d.locator(".actionSheet:visible, .MuiMenu-paper:visible").count() == 0)
    d.evaluate("()=>{localStorage.setItem('bf-prefs',JSON.stringify({calm:false}))}")
    reload(d, 8000)
    ok("off: the effects are back", d.evaluate("()=>!document.documentElement.classList.contains('bf-flat')"))
    ok("no script error in the app", not d.errs, d.errs)
    b9.close()

    print("a film starts")
    # Jellyfin waits for the end of the player's opening animation: a rule that removes animations stops every film
    for name, kw in (("desktop", {}), ("desktop, animations off in the system", {"still": True}), ("TV", {"layout": "tv", "size": (1920, 1080)}), ("phone", {"layout": "mobile", "size": (390, 844)})):
        b8, v = sign_in(p, ADMIN, **kw)
        film = v.evaluate("()=>ApiClient.getItems(ApiClient.getCurrentUserId(),{Recursive:true,IncludeItemTypes:'Movie',Fields:'MediaSources'}).then(r=>r.Items.filter(i=>i.RunTimeTicks>6e8)[0].Id)")
        v.evaluate("i=>{location.hash='#/details?id='+i+'&serverId='+ApiClient.serverId()}", film)
        v.wait_for_timeout(5000)
        v.locator(".btnPlay:visible, .btnReplay:visible").first.click()
        try:
            v.wait_for_function("()=>{var x=document.querySelector('video');return /^#.video/.test(location.hash)&&x&&x.readyState>2&&!x.paused}", timeout=20000)
        except Exception:
            pass
        st = v.evaluate("()=>{var x=document.querySelector('video');return [location.hash.slice(0,9),x&&x.readyState,x&&x.paused]}")
        ok("plays: " + name, st[0] == "#/video" and st[1] and st[1] > 2 and not st[2], st)
        b8.close()

    print("billboard off, defaults")
    settings(g)
    tab(g, "home")
    g.click('.bfs [data-sw="hero"]')
    save(g)
    reload(g, 9000)
    y = g.evaluate("()=>{var c=[...document.querySelectorAll('.homeSectionsContainer .card')].map(c=>c.getBoundingClientRect()).filter(r=>r.height);return Math.min(...c.map(r=>r.top))}")
    ok("no billboard: rows at the top", g.evaluate("()=>!document.querySelector('.bf-hero')||getComputedStyle(document.querySelector('.bf-hero')).display==='none'") and y < 320, y)
    shot(g, "6-sans-panneau")
    settings(g)
    tab(g, "nav")
    for i in range(g.locator('.bfs [data-bar^="top:"]').count()):
        b1 = g.locator('.bfs [data-bar="top:%d"]' % i)
        if b1.get_attribute("aria-checked") == "false":
            b1.click()
    ok("preview: more than four, icons only", g.evaluate("()=>[...document.querySelectorAll('.bfs .cap span')].filter(s=>s.querySelector('svg')).length") == 3)
    shot(g, "3b-plus-de-quatre")
    save(g)
    reload(g, 8000)
    many = g.evaluate("()=>[...document.querySelectorAll('#bf-cap .bf-tab-ic')].map(a=>a.title)")
    ok("more than four: Home and Favorites as icons, named on hover", sorted(many) == ["Accueil", "Favoris", "Recherche"], many)
    settings(g)
    for s in ("look", "nav", "home"):
        tab(g, s)
        g.click('.bfs [data-act="reset"]')
    save(g)

    print("logo")
    tab(g, "look")
    g.click('.bfs [data-logo="image"]')
    png = SRC / "l.png"
    g.locator(".bfs .wheel, .bfs .dots").first.screenshot(path=str(png))
    with g.expect_file_chooser() as fc:
        g.click('.bfs [data-act="pick"]')
    ok("the button opens the file window", True)
    fc.value.set_files(str(png))
    g.wait_for_timeout(900)
    save(g)
    ok("logo served", g.evaluate("()=>fetch(ApiClient.getUrl('Blackfrost/logo')).then(r=>r.status+' '+r.headers.get('content-type'))") == "200 image/png")
    import base64
    drop = """b=>{var u=Uint8Array.from(atob(b),c=>c.charCodeAt(0)),d=new DataTransfer();d.items.add(new File([u],'l.png',{type:'image/png'}));
      document.querySelector('.bfs .drop').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:d}))}"""
    url = "()=>document.querySelector('.bfs .logos [data-logo=image] img').src"
    u1 = g.evaluate(url)
    g.evaluate(drop, base64.b64encode(png.read_bytes()).decode())
    g.wait_for_timeout(900)
    ok("an image dropped on the page", g.evaluate(url) != u1 and "/Blackfrost/logo?v=" in g.evaluate(url), g.evaluate(url))
    g.route("https://images.example/**", lambda r: r.fulfill(status=200, content_type="image/png", headers={"access-control-allow-origin": "*"}, body=png.read_bytes()))
    g.fill('.bfs [data-k="logoUrl"]', "https://images.example/logo.png?ex=1")
    save(g)
    saved = "()=>ApiClient.getJSON(ApiClient.getUrl('Blackfrost/Theme')).then(s=>s.settings.logoUrl)"
    ok("a link is copied on the server", g.evaluate(saved).startswith("Blackfrost/logo?v="), g.evaluate(saved))
    # a browser told to keep the loader for hours: the page's <script> gets an old one until it is asked again
    kept = {"old": True, "asked": 0}

    def loader(r):
        if r.request.resource_type == "fetch":
            kept["old"] = False
            kept["asked"] += 1
        body = r.fetch().text()
        r.fulfill(content_type="text/javascript", body=body.replace('"name":"', '"name":"Old ', 1) if kept["old"] else body)

    g.route("**/Blackfrost/boot.js*", loader)
    g.reload()
    g.wait_for_timeout(9000)
    name = g.evaluate("()=>window.__bfBoot.cfg.name")
    ok("an old loader is replaced when the page opens, once", kept["asked"] == 1 and not name.startswith("Old"), (kept, name))
    g.unroute("**/Blackfrost/boot.js*")
    bad_logo = g.evaluate("()=>fetch(ApiClient.getUrl('Blackfrost/logo'),{method:'POST',headers:{Authorization:'MediaBrowser Token=\"'+ApiClient.accessToken()+'\"'},body:btoa('<html><script>1</script>')}).then(r=>r.status)")
    ok("not an image: refused", bad_logo == 400, bad_logo)

    print("updates")
    tab(g, "upd")
    publish("1.1.0", broken=True)
    g.click('.bfs [data-act="check"]')
    g.wait_for_timeout(1500)
    g.click('.bfs [data-act="install"]')
    g.wait_for_timeout(2500)
    ok("wrong checksum: refused", "refusée" in g.inner_text(".bfs .box") and "Thème " + V in g.inner_text(".bfs .box"), g.inner_text(".bfs .box"))
    publish("1.1.0", plugin="9.0.0.0")
    g.click('.bfs .box button')
    g.wait_for_timeout(1500)
    ok("needs a newer plugin: said", "plugin" in g.inner_text(".bfs .box"), g.inner_text(".bfs .box"))
    publish("1.1.0")
    g.click('.bfs .box button')
    g.wait_for_timeout(2500)
    if g.locator('.bfs [data-act="install"]').count():
        g.click('.bfs [data-act="install"]')
        g.wait_for_timeout(2500)
    g.wait_for_selector(".bfs .box", timeout=15000)
    g.wait_for_timeout(1500)
    ok("installed", "Thème 1.1.0" in g.inner_text(".bfs .box") and "À jour" in g.inner_text(".bfs .box"), g.inner_text(".bfs .box"))
    shot(g, "7-mise-a-jour")
    reload(g, 8000)
    ok("the new theme is served, no restart", "1.1.0" in g.evaluate(VAR, "--bf-test"))
    settings(g)
    tab(g, "upd")
    g.locator(".bfs [data-use]").last.click()
    g.wait_for_timeout(2500)
    g.wait_for_selector(".bfs .box", timeout=15000)
    g.wait_for_timeout(1500)
    ok("back to the first version", "Thème " + V in g.inner_text(".bfs .box"))
    run = """k=>ApiClient.getJSON(ApiClient.getUrl('ScheduledTasks')).then(t=>ApiClient.ajax({type:'POST',url:ApiClient.getUrl('ScheduledTasks/Running/'+t.find(x=>x.Key===k).Id)}))"""
    g.evaluate(run, "BlackfrostUpdateTheme")
    g.wait_for_timeout(3000)
    cur = "()=>ApiClient.getJSON(ApiClient.getUrl('Blackfrost/Theme')).then(s=>s.theme.version)"
    ok("the night leaves a version gone back from", g.evaluate(cur) == V, g.evaluate(cur))
    publish("1.2.0")
    g.evaluate(run, "BlackfrostUpdateTheme")
    g.wait_for_timeout(3000)
    ok("the night installs a newer one", g.evaluate(cur) == "1.2.0", g.evaluate(cur))

    print("languages")
    settings(g)
    tab(g, "lang")
    g.wait_for_timeout(800)
    ok("devices listed", g.locator(".bfs [data-dev]").count() > 0)
    n = "()=>[...document.querySelectorAll('.bfs .dev')].filter(r=>!r.hidden).length"
    total = g.evaluate(n)
    g.click('.bfs [data-act="find"]')
    g.keyboard.type("CHRÔME " + OTHER)
    ok("search: device and user, accents and capitals ignored", 0 < g.evaluate(n) < total, (g.evaluate(n), total))
    shot(g, "8-langues")
    g.fill('.bfs [data-act="find"]', "zzz")
    ok("search: nothing found is said", g.evaluate(n) == 0 and g.locator(".bfs .none").is_visible())
    g.fill('.bfs [data-act="find"]', "")
    ok("search: cleared", g.evaluate(n) == total)
    g.evaluate("()=>{window.same=1}")
    g.click('.bfs [data-sw="titles"]')
    save(g)
    ok("languages alone: no reload", g.evaluate("()=>window.same===1 && document.querySelector('.bfs [data-tab=lang]').getAttribute('aria-pressed')==='true'"))
    g.click('.bfs [data-sw="titles"]')
    save(g)
    mine = g.evaluate("()=>ApiClient.deviceId()")
    names = "()=>ApiClient.getItems(ApiClient.getCurrentUserId(),{Recursive:true,IncludeItemTypes:'Movie'}).then(r=>r.Items.map(i=>i.Name).join('|'))"
    g.select_option('.bfs [data-dev="%s"]' % mine, "none")
    g.wait_for_timeout(600)
    a = g.evaluate(names)
    g.select_option('.bfs [data-dev="%s"]' % mine, "fr")
    g.wait_for_timeout(600)
    ok("titles follow the device's language", a != g.evaluate(names), a)
    g.select_option('.bfs [data-dev="%s"]' % mine, "")

    src_ = (THEME / "blackfrost.js").read_text()
    ok("the theme reports the display language", "getUrl('Blackfrost/MyDevice'" in src_ and not any("MyDevice" in n for n in notes), [n for n in notes if "MyDevice" in n])
    print("whole server, other layouts, rights")
    g.click('.bfs [data-mode="all"]')
    save(g)
    b.close()
    for lay, size in (("desktop", (1280, 900)), ("tv", (1920, 1080)), ("mobile", (390, 844))):
        b, g = sign_in(p, OTHER, lay, size)
        ok(lay + ": themed", g.evaluate("()=>!!getComputedStyle(document.documentElement).getPropertyValue('--bf-k')") and not g.errs, g.errs)
        shot(g, "9-" + lay)
        if lay == "desktop":
            st = g.evaluate("()=>fetch(ApiClient.getUrl('Blackfrost/Theme'),{headers:{Authorization:'MediaBrowser Token=\"'+ApiClient.accessToken()+'\"'}}).then(r=>r.status)")
            ok("settings: administrators only", st == 403, st)
        b.close()
    code = lambda path: urllib.request.urlopen(URL + path).status
    try:
        code("/Blackfrost/theme/x/..%2F..%2Fsystem.xml")
        ok("no path out of the theme", False)
    except urllib.error.HTTPError as e:
        ok("no path out of the theme", e.code in (400, 404), e.code)

print("\n%s" % ("all passed" if not bad else "%d failed: %s" % (len(bad), ", ".join(bad))))
sys.exit(bool(bad))
