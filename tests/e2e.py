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


def ok(name, cond, info=""):
    print(("  ok   " if cond else "  FAIL ") + name + ("" if cond else "  " + str(info)))
    if not cond:
        bad.append(name)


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


def sign_in(p, user, layout="desktop", size=(1280, 900), dpr=1):
    b = p.chromium.launch(args=["--no-sandbox"], ignore_default_args=["--hide-scrollbars"])
    c = b.new_context(viewport={"width": size[0], "height": size[1]}, device_scale_factor=dpr, locale="fr-FR")
    c.add_init_script("localStorage.setItem('layout','%s')" % layout)
    g = c.new_page()
    g.errs = []
    g.on("pageerror", lambda e: g.errs.append(str(e)[:200]))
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
    g.wait_for_timeout(1000)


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
    ok("saved", g.locator('.bfs [data-act="save"]').inner_text() == "Enregistré")
    reload(g, 9000)
    ok("me: the admin has the theme", g.evaluate(themed), g.errs)
    ok("no script error", not g.errs, g.errs)
    b2, g2 = sign_in(p, OTHER)
    ok("me: the other user has not", not g2.evaluate(themed))
    b2.close()

    print("settings reach the theme")
    settings(g)
    ok("dashboard keeps Jellyfin's look", g.evaluate("()=>document.getElementById('blackfrost-css').disabled"))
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
    ok("scroll bars hidden", g.evaluate("()=>document.documentElement.classList.contains('bf-nobars')"))
    t = g.evaluate(tabs)
    ok("top bar: library shown, before Favorites, Home gone", t[0] == libs[movie] and t[1] == "Favoris" and "Accueil" not in t, t)
    r = g.evaluate(rail)
    ok("side bar order", r[1] == "Accueil" and r[-1] == "Menu", r)
    ok("no New label", g.locator("[data-bf-new]").count() == 0)
    ok("random title", g.evaluate("()=>document.querySelector('.bf-kick').textContent").lower() == "à découvrir", g.evaluate("()=>document.querySelector('.bf-kick').textContent"))
    g.click(".bf-rail .bf-slot:last-child")
    g.wait_for_timeout(700)
    ok("name shown as text", g.inner_text(".bf-wm") == "Ciné <b>", g.inner_text(".bf-wm"))
    shot(g, "5-theme-regle")
    ok("no script error", not g.errs, g.errs)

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
    for s in ("look", "nav", "home"):
        tab(g, s)
        g.click('.bfs [data-act="reset"]')
    save(g)

    print("logo")
    tab(g, "look")
    g.click('.bfs [data-logo="image"]')
    png = SRC / "l.png"
    g.locator(".bfs .wheel, .bfs .dots").first.screenshot(path=str(png))
    g.set_input_files(".bfs input[type=file]", str(png))
    g.wait_for_timeout(900)
    save(g)
    ok("logo served", g.evaluate("()=>fetch(ApiClient.getUrl('Blackfrost/logo')).then(r=>r.status+' '+r.headers.get('content-type'))") == "200 image/png")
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
    ok("installed", "Thème 1.1.0" in g.inner_text(".bfs .box") and "À jour" in g.inner_text(".bfs .box"), g.inner_text(".bfs .box"))
    shot(g, "7-mise-a-jour")
    reload(g, 8000)
    ok("the new theme is served, no restart", "1.1.0" in g.evaluate(VAR, "--bf-test"))
    settings(g)
    tab(g, "upd")
    g.locator(".bfs [data-use]").last.click()
    g.wait_for_timeout(1200)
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
    shot(g, "8-langues")
    mine = g.evaluate("()=>ApiClient.deviceId()")
    names = "()=>ApiClient.getItems(ApiClient.getCurrentUserId(),{Recursive:true,IncludeItemTypes:'Movie'}).then(r=>r.Items.map(i=>i.Name).join('|'))"
    g.select_option('.bfs [data-dev="%s"]' % mine, "none")
    g.wait_for_timeout(600)
    a = g.evaluate(names)
    g.select_option('.bfs [data-dev="%s"]' % mine, "fr")
    g.wait_for_timeout(600)
    ok("titles follow the device's language", a != g.evaluate(names), a)
    g.select_option('.bfs [data-dev="%s"]' % mine, "")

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
