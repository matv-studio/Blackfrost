#!/usr/bin/env python3
"""End-to-end tests on a throwaway Jellyfin 12.4 with the plugin and a small library.

  BLACKFROST_SOURCE=http://localhost:8099 <start jellyfin>
  tests/e2e.py <admin> <other user> <file with the password of both> [folder for screenshots]
"""
import hashlib, http.server, json, pathlib, shutil, sys, tempfile, threading, time, urllib.request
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
    ok("four or fewer: words kept", g.evaluate("()=>[...document.querySelectorAll('#bf-cap .bf-tab:not(.bf-tab-ic)')].length") == len(t) - 2, t)   # not the two that are icons only
    row = """()=>{var s=[...document.querySelectorAll('.homeSectionsContainer .emby-scroller')].filter(e=>e.offsetHeight).pop(),l=s.querySelector('.scrollSlider');
      if(!s.dataset.many){s.dataset.many=1;for(var i=0;i<14;i++)l.appendChild(l.querySelector('.card').cloneNode(true))}
      s.scrollIntoView({block:'center'});window.dispatchEvent(new Event('resize'));var c=[...l.querySelectorAll('.card')],b=s.previousElementSibling;
      return {x:Math.round(s.scrollLeft),w:Math.round(c[1].getBoundingClientRect().left-c[0].getBoundingClientRect().left),bar:(n=>n&&n.classList.contains('bf-bar')?n.offsetWidth:0)(s.nextElementSibling),arrows:b.classList.contains('bf-sbs')&&b.offsetHeight>0,jellyfin:document.querySelectorAll('.emby-scrollbuttons:not(.bf-sbs)').length}}"""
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
    g.evaluate("()=>__bfUser.set('bars',true)")
    g.wait_for_timeout(700)
    r1 = g.evaluate(row)
    ok("bars shown: a bar, no arrows", r1["bar"] > 0 and not r1["arrows"], r1)
    shot(g, "5c-barre")
    g.evaluate("()=>__bfUser.reset()")
    ok("no New label", g.locator("[data-bf-new]").count() == 0)
    ok("random title", g.evaluate("()=>document.querySelector('.bf-kick').textContent").lower() == "à découvrir", g.evaluate("()=>document.querySelector('.bf-kick').textContent"))
    g.click(".bf-rail .bf-slot:last-child")
    g.wait_for_timeout(700)
    ok("name shown as text", g.inner_text(".bf-wm") == "Ciné <b>", g.inner_text(".bf-wm"))
    shot(g, "5-theme-regle")
    ok("no script error", not g.errs, g.errs)

    print("cards: watched and favourite marks")
    bm, d = sign_in(p, ADMIN, size=(2560, 1440))
    was = d.evaluate("""async()=>{var u=ApiClient.getCurrentUserId(),all=(await ApiClient.getItems(u,{Recursive:true,IncludeItemTypes:'Movie',SortBy:'SortName'})).Items,m=[];
      // a translated title is not found by the search: keep those that are
      for(var x of all)if(m.length<3&&(await ApiClient.getItems(u,{Recursive:true,IncludeItemTypes:'Movie',searchTerm:x.Name.split(' :')[0]})).Items.some(y=>y.Id===x.Id))m.push(x);
      window.__set=async(i,p,f)=>{await (p?ApiClient.markPlayed(u,i,new Date()):ApiClient.markUnplayed(u,i));await ApiClient.updateFavoriteStatus(u,i,f)};
      await __set(m[0].Id,true,true);await __set(m[1].Id,true,false);await __set(m[2].Id,false,false);
      return {m:m.map(x=>[x.Id,x.UserData.Played,x.UserData.IsFavorite,x.Name]),v:(await ApiClient.getUserViews({},u)).Items.filter(x=>x.CollectionType==='movies')[0].Id}}""")
    MARK = """id=>{var c=[...document.querySelectorAll('.page:not(.hide) .card[data-id="'+id+'"]')].filter(e=>e.offsetWidth)[0],B=c.querySelector('.cardScalable');
      var m=(e,p)=>{var s=getComputedStyle(e,p);if(s.content!=='""'||s.display==='none'||s.position!=='absolute')return null;var B=c.querySelector('.cardScalable'),r=B.getBoundingClientRect(),z=r.width/B.offsetWidth,w=parseFloat(s.width),t=s.transform==='none'?0:new DOMMatrix(s.transform).m41;return [r.right-(parseFloat(s.right)+w/2-t)*z,r.bottom-(parseFloat(s.bottom)+w/2)*z,w*z,+s.opacity]};
      var b=q=>{var i=c.querySelector(q),r=i.closest('button').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,getComputedStyle(i).color]};
      var pi=c.querySelector('.playedIndicator'),at=getComputedStyle(B,'::after');
      return {check:m(c.querySelector('.cardPadder'),'::after'),heart:m(B,'::before'),bc:b('.cardOverlayButton-br :is(svg[data-testid=CheckIcon],.check)'),bh:b('.cardOverlayButton-br :is(svg[data-testid=FavoriteIcon],.favorite)'),corner:!!pi&&pi.offsetWidth>0,step:b('.cardOverlayButton-br button:nth-of-type(2) > *')[0]-b('.cardOverlayButton-br button:nth-of-type(1) > *')[0],edge:B.getBoundingClientRect().right,shown:[...c.querySelectorAll('.cardOverlayButton-br button')].map(x=>+getComputedStyle(x).opacity)}}"""
    near = lambda a, b: a is not None and all(abs(a[i] - b[i]) < .6 for i in range(3))
    GREEN, RED = "rgb(61, 220, 151)", "rgb(255, 77, 97)"
    for where, h in (("Movies page", "#/movies?topParentId=%s&collectionType=movies" % was["v"]), ("search", None)):
        for n, (i, _, _, name) in enumerate(was["m"]):
            if h is None or n == 0:
                if h is None:
                    d.evaluate("()=>{location.hash='#/home'}")
                    d.wait_for_timeout(2500)
                d.evaluate("h=>{location.hash=h}", h or "#/search?query=" + name.split(" :")[0].replace(" ", "%20"))
                d.wait_for_timeout(6000)
            d.mouse.move(5, 1300)
            d.wait_for_timeout(700)
            r = d.evaluate(MARK, i)
            corner = lambda m, slot: m is not None and m[3] == 1 and abs(r["edge"] - m[0] - m[2] / 2 - slot * r["step"]) < 16
            ok("%s, %s: in the corner, check then heart" % (where, ("watched and favourite", "watched", "neither")[n]),
               not r["corner"] and (corner(r["heart"], 0) and corner(r["check"], 1) and abs(r["heart"][0] - r["check"][0] - r["step"]) < 1 if n == 0
                                    else corner(r["check"], 0) and r["heart"] is None if n == 1 else r["check"] is None and r["heart"] is None), r)
            d.locator('.page:not(.hide) .card[data-id="%s"]:visible' % i).first.hover()
            d.wait_for_timeout(60)
            half = d.evaluate(MARK, i)
            d.wait_for_timeout(900)
            r = d.evaluate(MARK, i)
            z = d.evaluate("""i=>{var c=[...document.querySelectorAll('.page:not(.hide) .card[data-id="'+i+'"]')].filter(e=>e.offsetWidth)[0],p=c.querySelector('.cardScalable'),t=c.querySelector('.cardText-first'),P=p.getBoundingClientRect(),T=t.getBoundingClientRect(),h=p.offsetHeight,x=document.elementFromPoint(T.left+T.width/2,T.top+2);return {over:(P.bottom-P.top)/h,below:(P.bottom-c.querySelector('.cardBox').getBoundingClientRect().top-parseFloat(getComputedStyle(c.querySelector('.cardBox')).paddingTop)-h)/h,z:getComputedStyle(t).zIndex,top:t.contains(x)||x===t}}""", i)
            ok("   zoom upwards, title above it", z["over"] > 1.05 and z["below"] < .008 and z["z"] == "4" and z["top"], z)
            ok("   under the pointer: glides to its button, then the button alone",
               (n > 1 or near(r["check"], r["bc"]) and r["bc"][3] == GREEN and r["check"][3] == 0)
               and (n > 0 or near(r["heart"], r["bh"]) and r["bh"][3] == RED and r["heart"][3] == 0)
               and (n < 2 or r["bc"][3] not in (GREEN, RED) and r["bh"][3] not in (GREEN, RED))
               and all(x == 1 for x in r["shown"]) and (n > 1 or half["check"][3] == 1 and half["shown"][0] == 0), (half, r))
        if h:
            shot(d, "6-marques")
            c = d.locator('.page:not(.hide) .card[data-id="%s"]:visible' % was["m"][2][0]).first
            c.hover()
            d.wait_for_timeout(600)
            c.locator('.cardOverlayButton-br button').first.click()
            d.wait_for_timeout(1500)
            d.mouse.move(5, 900)
            d.wait_for_timeout(800)
            r = d.evaluate(MARK, was["m"][2][0])
            ok("marking as watched shows the check at once", r["check"] is not None and r["check"][3] == 1 and r["bc"][3] == GREEN, r)
            d.evaluate("i=>__set(i,false,false)", was["m"][2][0])
    ok("no script error", not d.errs, d.errs)
    # drawn scroll bars: the page's, and a row's
    d.evaluate("()=>localStorage.setItem('bf-prefs',JSON.stringify({bars:true}))")
    d.set_viewport_size({"width": 1280, "height": 800})
    reload(d, 7000)
    d.evaluate("i=>{location.hash='#/details?id='+i}", was["m"][0][0])
    d.wait_for_timeout(6000)
    BAR = """()=>{var q=s=>[...document.querySelectorAll(s)].filter(e=>e.offsetWidth)[0],o=e=>{if(!e)return null;var r=e.getBoundingClientRect(),t=e.firstChild.getBoundingClientRect(),c=getComputedStyle(e.firstChild).backgroundColor;return {x:t.x,y:t.y,w:t.width,h:t.height,left:r.x,color:c}};
      var b=q('.bf-bar:not(.bf-vbar):not(.off)');return {page:o(q('.bf-vbar:not(.off)')),row:o(b),at:b?b.previousElementSibling.scrollLeft:null,top:scrollY}}"""
    v = d.evaluate(BAR)["page"]
    ok("the page has its scroll bar", v is not None and v["h"] >= 48 and v["x"] + v["w"] >= 1279, v)
    d.mouse.move(v["x"] + 7, v["y"] + 20)
    d.mouse.down()
    d.mouse.move(v["x"] + 7, 790, steps=6)
    d.mouse.up()
    ok("and it drags", d.evaluate("()=>Math.abs(document.documentElement.scrollHeight-innerHeight-scrollY)<2"), d.evaluate(BAR))
    d.locator(".bf-bar:not(.bf-vbar):not(.off):visible").first.scroll_into_view_if_needed()
    d.wait_for_timeout(500)
    v = d.evaluate(BAR)["row"]
    d.mouse.move(v["x"] + 30, v["y"] + 7)
    d.mouse.down()
    d.mouse.move(v["x"] + 130, v["y"] + 7, steps=6)
    r = d.evaluate(BAR)
    d.mouse.up()
    ok("a row's bar starts at the row's edge and drags", abs(v["x"] - v["left"]) < 1 and r["at"] > 50 and abs(r["row"]["x"] - v["x"] - 100) < 2, (v, r))
    ok("the entry of the page in the side bar takes the accent", d.evaluate("""()=>{var i=document.createElement('i');i.style.color='var(--bf-accent-fg)';document.body.appendChild(i);var a=getComputedStyle(i).color,e=document.querySelector('.bf-slot.on');i.remove();
      return !!e&&getComputedStyle(e.querySelector('.bf-rb')).color===a&&getComputedStyle(e,'::before').backgroundColor===a}"""))
    ok("the main button is see-through", d.evaluate("()=>document.documentElement.classList.contains('bf-pale')") or d.evaluate("()=>{var e=[...document.querySelectorAll('.btnPlay')].filter(x=>x.offsetWidth)[0],s=getComputedStyle(e);return /0\\.42/.test(s.backgroundImage)&&/0\\.6/.test(s.backgroundColor)}"))
    d.evaluate("async m=>{var u=ApiClient.getCurrentUserId();for(var x of m){await (x[1]?ApiClient.markPlayed(u,x[0],new Date()):ApiClient.markUnplayed(u,x[0]));await ApiClient.updateFavoriteStatus(u,x[0],x[2])}}", was["m"])
    bm.close()

    print("theme settings, each user's own")
    CLEAN = "async()=>{var u=ApiClient.getCurrentUserId();Object.keys(localStorage).filter(k=>/^bf-(user|news|prefs)/.test(k)).forEach(k=>localStorage.removeItem(k));var x=await ApiClient.getDisplayPreferences('blackfrost',u,'blackfrost');delete x.CustomPrefs.news;await ApiClient.updateDisplayPreferences('blackfrost',x,u,'blackfrost')}"
    ACC = "()=>getComputedStyle(document.documentElement).getPropertyValue('--bf-accent').trim()"
    for who in (ADMIN, OTHER):
        bt, d = sign_in(p, who, size=(1600, 900), ua="JellyfinDesktop/2.1.0-pre2 (Winnt; x86_64) Chrome/130.0.0.0")
        if who != ADMIN:   # the theme is for the administrator alone at this point: open it to this one
            d.context.route("**/Blackfrost/boot.js*", lambda r: r.fulfill(content_type="text/javascript", body=r.fetch().text().replace('"mode":"me"', '"mode":"all"', 1)))
        d.evaluate(CLEAN)
        reload(d, 8000)
        n = d.evaluate("()=>{var e=document.querySelector('.bf-news'),b=document.querySelector('header.MuiAppBar-root button[aria-controls=app-user-menu]');if(!e)return null;var r=e.getBoundingClientRect(),q=b.getBoundingClientRect(),a=parseFloat(e.style.getPropertyValue('--bf-nx'));return {under:r.top-q.bottom,arrow:r.left+a-(q.left+q.width/2),right:innerWidth-r.right}}")
        ok("the note sits under the profile picture", n and 0 < n["under"] < 30 and abs(n["arrow"]) < 1 and n["right"] >= 12, n)
        reload(d, 8000)
        ok("it stays until it is closed", d.locator(".bf-news:visible").count() == 1)
        d.click(".bf-news-x")
        d.wait_for_timeout(1500)
        reload(d, 8000)
        ok("closed: gone", d.locator(".bf-news").count() == 0)
        d.evaluate("()=>localStorage.removeItem('bf-news-'+ApiClient.getCurrentUserId())")
        reload(d, 8000)
        ok("closed: not on another device either", d.locator(".bf-news").count() == 0)
        base = d.evaluate(ACC)
        menu = lambda: (d.locator('button[aria-controls="app-user-menu"]:visible').first.click(), d.wait_for_timeout(700))
        menu()
        t = d.evaluate("()=>[...document.querySelectorAll('#app-user-menu [role=menuitem]')].map(e=>e.className.includes('bf-ts-i')?'*':(e.getAttribute('href')||''))")
        ok("the entry follows Settings", t.count("*") == 1 and "mypreferencesmenu" in t[t.index("*") - 1], t)
        d.click(".bf-ts-i")
        d.wait_for_timeout(700)
        ok("server settings: administrators only", d.locator(".bf-ts-srv").count() == (1 if who == ADMIN else 0))
        shot(d, "7-reglages-" + ("admin" if who == ADMIN else "autre"))
        d.click('.bf-ts [data-set="accent"][data-v="#f5f5f4"]')
        z = d.evaluate("()=>{var s=getComputedStyle(document.documentElement);return [document.documentElement.classList.contains('bf-pale'),s.getPropertyValue('--bf-btn'),s.getPropertyValue('--bf-btn-ink').trim()]}")
        ok("white: denser buttons, dark text", z[0] and "0.880" in z[1] and z[2] == "#0a0a0b", z)
        ok("white: no accent scope to choose", d.locator('.bf-ts [data-set="reach"]:visible').count() == 0)
        d.click('.bf-ts [data-set="accent"][data-v="#4aa8ff"]')
        z = d.evaluate("()=>{var s=getComputedStyle(document.documentElement);return [document.documentElement.classList.contains('bf-pale'),s.getPropertyValue('--bf-btn'),s.getPropertyValue('--bf-btn-ink').trim()]}")
        ok("a colour: tinted glass, white text", not z[0] and "0.420" in z[1] and z[2] == "#ffffff", z)
        ok("a colour: the scope is back", d.locator('.bf-ts [data-set="reach"]:visible').count() == 2)
        d.click('.bf-ts [data-set="reach"][data-v="wide"]')
        d.click('.bf-ts [data-set="play"][data-v="center"]')
        d.click('.bf-ts [data-sw="calm"]')
        st = "()=>{var c=document.documentElement.classList;return [getComputedStyle(document.documentElement).getPropertyValue('--bf-accent').trim(),c.contains('bf-wide'),c.contains('bf-playcorner'),c.contains('bf-flat')]}"
        ok("each choice shows at once", d.evaluate(st) == ["#4aa8ff", True, False, True], d.evaluate(st))
        d.click('.bf-ts [data-tab="nav"]')
        bars = "()=>[...document.querySelectorAll('#bf-cap .bf-tab,.bf-rail .bf-slot')].map(e=>e.getAttribute('aria-label')||e.innerText)"
        b0 = d.evaluate(bars)
        d.locator('.bf-ts [data-bar="side"][data-id^="lib:"]').last.click()
        d.wait_for_timeout(400)
        b1 = d.evaluate(bars)
        ok("an entry of the side bar goes, the order stays", len(b1) == len(b0) - 1 and [x for x in b0 if x in b1] == [x for x in b1], (b0, b1))
        d.click('.bf-ts [data-tab="home"]')
        d.click('.bf-ts [data-sw="hero"]')
        d.wait_for_timeout(500)
        ok("billboard off", d.locator("#bf-hero:visible").count() == 0)
        d.keyboard.press("Escape")
        ok("Escape closes", d.locator(".bf-ts").count() == 0)
        menu()
        d.click(".bf-ts-i")
        d.wait_for_timeout(500)
        h0 = d.evaluate("()=>location.hash")
        ok("no layer over the page", d.evaluate("()=>{var e=document.elementFromPoint(500,600);return !!e&&!e.closest('.bf-ts,.bf-ts-v')}"))
        d.mouse.click(500, 700)
        d.wait_for_timeout(600)
        ok("a click beside the window only closes it", d.locator(".bf-ts").count() == 0 and d.evaluate("()=>location.hash") == h0)
        d.wait_for_timeout(1700)
        heal = "()=>{var s=document.querySelector('.bf-heal');return s?[getComputedStyle(s).display,s.style.transform]:null}"
        ok("Jellyfin Desktop: at rest, no extra layer", (d.evaluate(heal) or ["none"])[0] == "none", d.evaluate(heal))
        d.mouse.wheel(0, 200)
        seen = []
        for _ in range(24):
            d.wait_for_timeout(50)
            seen.append(tuple(d.evaluate(heal) or ()))
        ok("after a change, the window is drawn again several times", len({x for x in seen if x and x[0] != "none"}) == 2, seen[:8])
        d.mouse.wheel(0, -400)
        reload(d, 8000)
        ok("kept", d.evaluate(st) == ["#4aa8ff", True, False, True] and d.locator("#bf-hero:visible").count() == 0, d.evaluate(st))
        # a new theme, or other settings on the server, change nothing for them
        d.context.route("**/Blackfrost/boot.js*", lambda r: r.fulfill(content_type="text/javascript", body=r.fetch().text().replace('"mode":"me"', '"mode":"all"', 1).replace('"accent":"', '"reach":"standard","accent":"#00ff00","x":"', 1)))
        reload(d, 8000)
        ok("the server's settings do not replace them", d.evaluate(st) == ["#4aa8ff", True, False, True], d.evaluate(st))
        # Jellyfin's apps have one more entry, "Client settings"
        menu()
        d.evaluate("()=>{var m=document.querySelector('#app-user-menu .MuiList-root');m.querySelector('.bf-ts-i').remove();var h=m.querySelector('hr'),i=m.querySelector('li.MuiMenuItem-root').cloneNode(true);i.id='cs';i.querySelector('svg').setAttribute('data-testid','AppSettingsAltIcon');h.after(i);i.after(h.cloneNode())}")
        d.wait_for_timeout(500)
        ok("in the apps, the entry follows Client settings", d.evaluate("()=>document.getElementById('cs').nextElementSibling.classList.contains('bf-ts-i')"))
        d.click(".bf-ts-i")
        d.wait_for_timeout(500)
        d.click('.bf-ts [data-act="reset"]')
        ok("reset: the server's again", d.evaluate(ACC) == "#00ff00" and d.evaluate("()=>localStorage.getItem('bf-user-'+ApiClient.getCurrentUserId())") is None, d.evaluate(ACC))
        ok("no script error", not d.errs, d.errs)
        bt.close()
    bt, d = sign_in(p, ADMIN, layout="tv", size=(1920, 1080))
    d.evaluate("()=>{location.hash='#/mypreferencesmenu'}")
    d.wait_for_timeout(4000)
    d.focus("#myPreferencesMenuPage .bf-ts-i")
    d.keyboard.press("Enter")
    d.wait_for_timeout(600)
    at = "()=>['data-tab','data-set','data-act'].map(k=>document.activeElement.getAttribute(k)).filter(Boolean)[0]||document.activeElement.className"
    seen = [d.evaluate(at)]
    for _ in range(3):
        d.keyboard.press("ArrowDown")
        seen.append(d.evaluate(at))
    ok("TV: the remote goes down line by line", seen == ["look", "accent", "reach", "radius"], seen)
    v = d.evaluate("()=>document.activeElement.value")
    d.keyboard.press("ArrowRight")
    ok("TV: left and right move the slider", d.evaluate("()=>+document.activeElement.value") == int(v) + 1)
    d.keyboard.press("Escape")
    ok("TV: Back closes and returns to the entry", d.locator(".bf-ts").count() == 0 and "bf-ts-i" in d.evaluate("()=>document.activeElement.className"))
    d.evaluate("()=>__bfUser.reset()")
    bt.close()

    print("rows: pointer, drag, selection box; player: icons")
    bt, d = sign_in(p, ADMIN, size=(1920, 1080))
    d.evaluate("""()=>{var s=[...document.querySelectorAll('.homeSectionsContainer .emby-scroller')].filter(e=>e.offsetHeight).pop(),l=s.querySelector('.scrollSlider');for(var i=0;i<14;i++)l.appendChild(l.querySelector('.card').cloneNode(true));s.id='ROW';s.scrollIntoView({block:'center'});window.dispatchEvent(new Event('resize'))}""")
    d.wait_for_timeout(700)
    d.evaluate("()=>__bfUser.set('bars',true)")
    d.wait_for_timeout(700)
    z = d.locator("#ROW + .bf-bar").bounding_box()
    d.evaluate("()=>{window.pos=[];(function f(){pos.push(Math.round(document.getElementById('ROW').scrollLeft));if(pos.length<60)requestAnimationFrame(f)})()}")
    d.mouse.click(z["x"] + z["width"] * .6, z["y"] + z["height"] / 2)
    d.wait_for_timeout(1300)
    z = d.evaluate("()=>pos")
    ok("a click beside the bar glides there", len(set(z)) > 6 and z[-1] > 100 and z == sorted(z), z[:20])
    d.evaluate("()=>{document.getElementById('ROW').scrollLeft=0;__bfUser.reset()}")
    d.wait_for_timeout(500)
    A, B2, TX = (d.locator("#ROW .card").nth(i).locator(q).first.bounding_box() for i, q in ((1, ".cardScalable"), (2, ".cardScalable"), (1, ".cardText")))

    def under(x, y):
        d.mouse.move(5, 5)
        d.wait_for_timeout(400)
        d.mouse.move(x, y)
        d.wait_for_timeout(120)
        return d.evaluate("()=>document.querySelectorAll('#ROW .card:hover').length")
    z = [under((A["x"] + A["width"] + B2["x"]) / 2, A["y"] + 90), under(A["x"] + 50, A["y"] - 5), under(A["x"] + 3, TX["y"] + TX["height"] / 2), under(TX["x"] + TX["width"] / 2, TX["y"] + TX["height"] / 2), under(A["x"] + 50, A["y"] + 50)]
    ok("only the picture and the words answer to the pointer", z == [0, 0, 0, 1, 1], z)
    at, X, YY = "()=>document.getElementById('ROW').scrollLeft", A["x"] + 100, A["y"] + 120
    d.mouse.move(X, YY)
    d.mouse.down()
    for i in range(12):
        d.mouse.move(X - (i + 1) * 25, YY)
        d.wait_for_timeout(16)
    x1 = d.evaluate(at)
    d.mouse.up()
    d.wait_for_timeout(1200)
    ok("hold and drag moves the row, then it glides", abs(x1 - 300) < 3 and d.evaluate(at) > x1 + 10, (x1, d.evaluate(at)))
    ok("a drag opens nothing", "details" not in d.evaluate("()=>location.hash") and d.locator(".itemSelectionPanel").count() == 0)
    d.mouse.move(X, YY)
    d.mouse.down()
    d.mouse.move(X - 40, YY, steps=4)
    d.wait_for_timeout(900)
    d.mouse.up()
    ok("dragged and held: no selection", d.locator(".itemSelectionPanel").count() == 0)
    d.wait_for_timeout(300)
    z = d.evaluate("()=>{var c=[...document.querySelectorAll('#ROW .card')].map(c=>c.querySelector('.cardScalable').getBoundingClientRect()).filter(r=>r.left>150&&r.right<1700)[2];return [c.left+c.width/2,c.top+c.height/3]}")
    d.mouse.click(*z)
    d.wait_for_timeout(2500)
    ok("a plain click still opens the title", "details" in d.evaluate("()=>location.hash"), d.evaluate("()=>location.hash"))
    d.evaluate("()=>{location.hash='#/home'}")
    d.wait_for_timeout(3000)
    box = d.locator('[data-bf-sec="resume"] .card:visible, [data-bf-sec="nextup"] .card:visible').first
    box.scroll_into_view_if_needed()
    box.locator(".cardScalable").hover()
    d.wait_for_timeout(700)
    z = box.evaluate("c=>{var p=c.querySelector('.cardScalable'),s=c.querySelector('.bf-sel .checkboxOutline');return [p.getBoundingClientRect().width/p.offsetWidth,s.getBoundingClientRect().width/s.offsetWidth]}")
    ok("the selection box grows with the picture", z[0] > 1.05 and abs(z[0] - z[1]) < .02, z)
    film = d.evaluate("async()=>(await ApiClient.getItems(ApiClient.getCurrentUserId(),{Recursive:true,IncludeItemTypes:'Movie',SortBy:'Runtime',SortOrder:'Descending',Limit:1})).Items[0].Id")
    d.evaluate("i=>{location.hash='#/details?id='+i}", film)
    d.wait_for_timeout(5000)
    d.locator(".btnPlay:visible, .btnReplay:visible").first.click()
    d.wait_for_selector("video", timeout=20000)
    d.wait_for_timeout(3000)
    d.mouse.move(500, 500)
    d.mouse.move(520, 520)
    d.wait_for_timeout(400)
    z = d.evaluate("""()=>[...document.querySelectorAll('.videoOsdBottom .buttons button')].filter(b=>b.offsetWidth).map(b=>{var i=b.querySelector('.material-icons'),r=b.getBoundingClientRect(),q=i.getBoundingClientRect(),s=getComputedStyle(i,'::before');
      return [i.className.split(' ').pop(),q.left+q.width/2-r.left-r.width/2,q.top+q.height/2-r.top-r.height/2,/svg/.test(s.maskImage||s.webkitMaskImage)&&s.content==='""']})""")
    ok("player icons: on the middle of their disc", len(z) > 5 and all(abs(i[1]) < .3 and abs(i[2]) < .3 and i[3] for i in z), z)
    sl = d.locator(".osdPositionSlider").bounding_box()
    d.mouse.move(sl["x"] + sl["width"] * .3, sl["y"] + sl["height"] / 2)
    d.wait_for_timeout(700)
    ok("time under the pointer: white", d.evaluate("()=>[...document.querySelectorAll('.sliderBubble:not(.hide) :is(.sliderBubbleText,.chapterThumbText)')].every(e=>getComputedStyle(e).color==='rgb(255, 255, 255)')"))
    d.go_back()
    d.wait_for_timeout(1500)
    ok("no script error", not d.errs, d.errs)
    bt.close()

    print("requests")   # with the real TMDB: the test server needs the network
    API = """async([m,p,b])=>{var r=await fetch(ApiClient.getUrl('Blackfrost/Requests'+p),{method:m,headers:{'Content-Type':'application/json','Authorization':'MediaBrowser Token="'+ApiClient.accessToken()+'"'},body:b?JSON.stringify(b):undefined});
      var t=await r.text();return [r.status,t?JSON.parse(t):null]}"""
    ITEM = """async([name,ids])=>{var u=ApiClient.getCurrentUserId(),r=await ApiClient.getItems(u,{Recursive:true,IncludeItemTypes:'Movie',SearchTerm:name,Fields:'ProviderIds'}),it=await ApiClient.getItem(u,r.Items[0].Id),was=it.ProviderIds;
      if(ids){it.ProviderIds=Object.assign({},was,ids);await ApiClient.updateItem(it)}return was}"""
    MEDIA = pathlib.Path(PWF).resolve().parent / "media"
    CLIP = min((p for p in MEDIA.rglob("*") if p.suffix in (".mkv", ".mp4")), key=lambda p: p.stat().st_size)
    br, r = sign_in(p, ADMIN, size=(1440, 900))
    bv, v = sign_in(p, OTHER, size=(1280, 900))
    v.context.route("**/Blackfrost/boot.js*", lambda x: x.fulfill(content_type="text/javascript", body=x.fetch().text().replace('"mode":"me"', '"mode":"all"', 1)))
    reload(v)
    api = lambda g, *a: g.evaluate(API, list(a) + [None] * (3 - len(a)))
    lst = lambda g: api(g, "GET", "?lang=fr")[1]
    clean = lambda: [api(r, "DELETE", "/%s/%d?everyone=true" % (x["Kind"], x["Id"])) for x in lst(r)]
    clean()
    TITLES = "async on=>{var u=ApiClient.getUrl('Blackfrost/Theme'),was=(await ApiClient.getJSON(u)).translateTitles;await ApiClient.ajax({type:'POST',url:u,contentType:'application/json',data:JSON.stringify({translateTitles:on})});return was}"
    titles_ = r.evaluate(TITLES, True)
    extra = []
    card = lambda g, t: g.locator('.bf-rq-c:has(b a:text-is("%s"))' % t).first
    find = lambda g, q: (g.fill(".bf-rq-bar input", q), g.wait_for_timeout(3500))
    try:
        nav = r.evaluate("()=>[[...document.querySelectorAll('#bf-cap .bf-tab')].map(e=>e.dataset.k),[...document.querySelectorAll('.bf-rail .bf-slot')].map(e=>e.getAttribute('aria-label'))]")
        ok("top bar: left of the magnifier; side bar: under it", nav[0].index("req") + 1 == nav[0].index("search") and nav[1].index("Recherche") + 1 == nav[1].index("Demander du contenu"), nav)
        r.click('.bf-tab[data-k="req"]')
        r.wait_for_timeout(2500)
        z = r.evaluate("()=>{var b=document.querySelector('.bf-rq'),i=b.querySelector('.bf-rq-bar').getBoundingClientRect();return {alone:b.classList.contains('alone'),mid:Math.abs(i.left+i.width/2-innerWidth/2),focus:document.activeElement===b.querySelector('input'),on:document.querySelector('.bf-tab.on').dataset.k,x:document.documentElement.scrollWidth-innerWidth,other:[...b.parentNode.children].filter(e=>e!==b&&e.offsetHeight).length}}")
        ok("nothing asked: the field alone, in the middle, ready to type", z["alone"] and z["mid"] < 60 and z["focus"] and z["on"] == "req" and z["x"] <= 0 and z["other"] == 0, z)
        find(r, "dune")
        ok("a film of the library: available, opens it, cannot be asked for", card(r, "Dune").locator("small").inner_text() == "Déjà disponible" and card(r, "Dune").locator("a.bf-rq-l").count() == 1 and card(r, "Dune").locator("button").count() == 0)
        ok("nor through the API", api(r, "POST", "", {"Kind": "movie", "Id": 438631, "Lang": "fr"})[1]["Status"] == "have")
        r.click('.bf-rq-tabs [data-v="series"]')
        ok("the type filters", set(r.evaluate("()=>[...document.querySelectorAll('.bf-rq-c')].map(e=>e.dataset.k.split(':')[0])")) == {"series"})
        find(r, "bac nord")
        r.keyboard.press("Escape")
        r.wait_for_timeout(300)
        ok("Escape empties the field", r.input_value(".bf-rq-bar input") == "")
        find(r, "bac nord")
        card(r, "BAC Nord").locator("button").click()
        r.wait_for_selector(".bf-rq-t")
        BAC = lst(r)[0]["Id"]
        ok("a film: asked in one click, which can be undone", "Demande ajoutée" in r.inner_text(".bf-rq-t") and card(r, "BAC Nord").locator("small").inner_text() == "Demandé par toi" and len(lst(r)) == 1, lst(r))
        r.click(".bf-rq-t button")
        r.wait_for_timeout(2000)
        ok("undone", lst(r) == [] and card(r, "BAC Nord").locator(".go").count() == 1)
        card(r, "BAC Nord").locator("button").click()
        r.wait_for_timeout(1500)
        ok("twice the same: refused", api(v, "POST", "", {"Kind": "movie", "Id": BAC, "Lang": "fr"})[1]["Status"] in ("asked",), api(v, "POST", "", {"Kind": "movie", "Id": BAC, "Lang": "fr"}))
        # seasons
        find(r, "the office")
        ok("a series partly here says so", card(r, "The Office (US)").locator("small").inner_text() == "En partie disponible")
        card(r, "The Office (US)").locator("button").click()
        r.wait_for_selector(".bf-rq-win")
        go = lambda: (r.inner_text('.bf-rq-win [data-w="ok"]'), r.is_disabled('.bf-rq-win [data-w="ok"]'))
        ok("seasons: nothing chosen, nothing to send", go() == ("Demander", True) and r.locator(".bf-rq-win [data-n]").count() == 10, go())
        ok("what is here of a season", "2 sur 22 disponibles" in r.inner_text('.bf-rq-win [data-n="2"]'))
        r.click('.bf-rq-win [data-w="all"]')
        a1 = go()
        r.click('.bf-rq-win [data-n="4"]')
        a2 = (go(), r.get_attribute('.bf-rq-win [data-w="all"]', "aria-checked"))
        sp = r.get_attribute('.bf-rq-win [data-n="0"]', "aria-checked")
        ok("all the seasons in one click, not the specials, then one less", a1 == ("Demander toutes les saisons", False) and a2 == (("Demander 8 saisons", False), "mixed") and sp == "false", (a1, a2, sp))
        r.click('.bf-rq-win [data-w="all"]')
        r.click('.bf-rq-win [data-w="all"]')
        ok("again: none", go()[1])
        r.click('.bf-rq-win [data-n="1"]')
        r.click('.bf-rq-win [data-n="3"]')
        r.click('.bf-rq-win [data-w="ok"]')
        r.wait_for_timeout(2500)
        x = [t for t in lst(r) if t["Kind"] == "series"]
        ok("two seasons asked for", len(x) == 1 and x[0]["MySeasons"] == [1, 3], x)
        # another person: sees them, adds hers, cannot touch the others
        v.evaluate("()=>{location.hash='#/search?bf=request'}")
        v.wait_for_timeout(3000)
        ok("everybody sees the list", v.locator(".bf-rq-c").count() == 2 and v.locator(".bf-rq-c button").count() == 0 and "Demandé par tester" in v.locator(".bf-rq-f").first.get_attribute("aria-label"), v.evaluate("()=>document.querySelector('.bf-rq-body').innerText"))
        api(v, "DELETE", "/movie/%d" % BAC)
        ok("nobody removes another's request", len(lst(v)) == 2 and api(v, "DELETE", "/movie/%d?everyone=true" % BAC)[0] == 403)
        find(v, "the office")
        card(v, "The Office (US)").locator("button").click()
        v.wait_for_selector(".bf-rq-win")
        z = v.evaluate("()=>[...document.querySelectorAll('.bf-rq-win .bf-rq-s.off')].map(e=>e.innerText.split('\\n')[0].trim())")
        ok("a season asked by somebody else cannot be asked again", z == ["Saison 1", "Saison 3"], z)
        v.click('.bf-rq-win [data-n="5"]')
        v.click('.bf-rq-win [data-w="ok"]')
        v.wait_for_timeout(2500)
        x = [t for t in lst(v) if t["Kind"] == "series"][0]
        ok("one poster, two people, each their seasons", x["Seasons"] == [1, 3, 5] and x["MySeasons"] == [5] and len(x["People"]) == 2, x)
        # change
        r.click('.bf-rq-bar button')
        r.wait_for_timeout(1500)
        shot(r, "requests-list")
        c = r.locator('.bf-rq-c[data-k="series:2316"]')
        ok("the list: seasons in words, both faces", c.locator("small").inner_text() == "Saisons 1, 3, 5" and c.locator(".bf-rq-f").count() == 2, c.inner_text())
        c.locator('[data-a="seasons"]').click()
        r.wait_for_selector(".bf-rq-win")
        z = (go(), r.locator('.bf-rq-win [aria-checked="true"]').count())
        r.click('.bf-rq-win [data-n="3"]')
        r.click('.bf-rq-win [data-w="ok"]')
        r.wait_for_timeout(2000)
        ok("one's own request can be changed", z == (("Enregistrer", True), 2) and [t for t in lst(r) if t["Kind"] == "series"][0]["MySeasons"] == [1], (z, lst(r)))
        c.locator('[data-a="seasons"]').click()
        r.wait_for_selector(".bf-rq-win")
        r.mouse.click(300, 850)
        r.wait_for_timeout(300)
        ok("a click beside the window closes it", r.locator(".bf-rq-win").count() == 0 and "bf=request" in r.url)
        # the administrator removes for everybody
        api(v, "POST", "", {"Kind": "movie", "Id": 335984, "Lang": "fr"})
        r.evaluate("()=>{document.dispatchEvent(new Event('visibilitychange'))}")
        r.wait_for_timeout(1500)
        c = r.locator('.bf-rq-c[data-k="movie:335984"]')
        ok("the list follows what others ask", c.count() == 1)
        c.locator('[data-a="dropall"]').click()
        r.wait_for_timeout(1500)
        ok("an administrator removes any request", not [t for t in lst(r) if t["Id"] == 335984])
        # the same work under another number
        was = r.evaluate(ITEM, ["Arrival", {"Tmdb": "999999999"}])
        r.wait_for_timeout(1500)
        z = api(r, "POST", "", {"Kind": "movie", "Id": 329865, "Lang": "fr"})[1]
        ok("another TMDB number, same IMDb number: refused", z["Status"] == "have", z)
        r.evaluate(ITEM, ["Arrival", {"Imdb": ""}])
        r.wait_for_timeout(1500)
        find(r, "premier contact 2016")
        c = r.locator('.bf-rq-c[data-k="movie:329865"]')
        c.locator("button").click()
        r.wait_for_selector(".bf-rq-win.like")
        shot(r, "requests-same")
        ok("no common number, same title and year: the question", "Est-ce le même titre" in r.inner_text(".bf-rq-win") and "Déjà disponible" in r.inner_text(".bf-rq-win") and not [t for t in lst(r) if t["Id"] == 329865])
        r.click('.bf-rq-win [data-w="other"]')
        r.wait_for_timeout(2000)
        ok("asked anyway", len([t for t in lst(r) if t["Id"] == 329865]) == 1)
        r.evaluate(ITEM, ["Arrival", {"Tmdb": was["Tmdb"], "Imdb": was["Imdb"]}])
        r.wait_for_timeout(1500)
        ok("identified at last: off the list", not [t for t in lst(r) if t["Id"] == 329865])
        # what arrives leaves the list by itself
        r.click('.bf-rq-bar button')
        film, saison = MEDIA / "Movies/BAC Nord (2021)", MEDIA / "TV/The Office (2005)/Season 01"
        film.mkdir(parents=True, exist_ok=True)
        saison.mkdir(parents=True, exist_ok=True)
        shutil.copy(CLIP, film / ("BAC Nord (2021)" + CLIP.suffix))
        for n in range(1, 6):
            shutil.copy(CLIP, saison / ("The Office S01E%02d%s" % (n, CLIP.suffix)))
        # two series of the library whose seasons are all here but the last: one season out, one only announced
        for show, name, n1, n2 in (("Lioness (2023)", "Lioness", 8, 8), ("Severance (2022)", "Severance", 9, 10)):
            for s_, n in ((1, n1), (2, n2)):
                d = MEDIA / "TV" / show / ("Season %02d" % s_)
                d.mkdir(parents=True, exist_ok=True)
                for e in range(1, n + 1):
                    q = d / ("%s S%02dE%02d%s" % (name, s_, e, CLIP.suffix))
                    if not list(d.glob("%s S%02dE%02d.*" % (name, s_, e))):
                        shutil.copy(CLIP, q)
                        extra.append(q)
        SCAN = "()=>ApiClient.ajax({type:'POST',url:ApiClient.getUrl('Library/Refresh')})"
        r.evaluate(SCAN)
        for _ in range(40):
            r.wait_for_timeout(3000)
            x = lst(r)
            if not [t for t in x if t["Id"] == BAC]:
                break
        r.wait_for_timeout(8000)
        ok("the film has arrived: off the list", not [t for t in lst(r) if t["Id"] == BAC], x)
        for _ in range(40):   # the scan goes on after the film
            s1 = [q for q in api(r, "GET", "/Series/2316?lang=fr")[1]["Seasons"] if q["Number"] == 1][0]
            if s1["Have"] >= 5:
                break
            r.wait_for_timeout(3000)
        ok("five episodes out of six: the season stays", s1["Have"] == 5 and [t for t in lst(r) if t["Id"] == 2316][0]["MySeasons"] == [1], s1)
        shutil.copy(CLIP, saison / ("The Office S01E06" + CLIP.suffix))
        r.evaluate(SCAN)
        for _ in range(40):
            r.wait_for_timeout(3000)
            x = [t for t in lst(v) if t["Id"] == 2316]
            if x and x[0]["Seasons"] == [5]:
                break
        ok("the whole season: off the list, the other person's stays", x and x[0]["Seasons"] == [5] and len(x[0]["People"]) == 1, x)
        r.wait_for_timeout(2000)
        r.evaluate("()=>{document.dispatchEvent(new Event('visibilitychange'))}")
        r.wait_for_timeout(1500)
        ok("and off the page", r.locator(".bf-rq-c").count() == 1)
        # a series already here, with one more season
        for q, k, soon in (("lioness 2023", "series:113962", False), ("severance", "series:95396", True)):
            for _ in range(30):
                z = {x["Number"]: x for x in api(r, "GET", "/Series/%s?lang=fr" % k.split(":")[1])[1]["Seasons"]}
                if z[1]["State"] == z[2]["State"] == "have":
                    break
                r.wait_for_timeout(3000)
            find(r, q)
            c = r.locator('.bf-rq-c[data-k="%s"]' % k)
            t = c.locator("small").inner_text()
            ok(q + ": every season here but the third, which can be asked for", t == ("Saison 3 à venir" if soon else "Saison 3 manquante") and c.locator("button.go").count() == 1, (t, z))
            c.locator("button.go").click()
            r.wait_for_selector(".bf-rq-win")
            w = r.evaluate("()=>[[...document.querySelectorAll('.bf-rq-win [data-n][aria-checked=true]')].map(e=>e.dataset.n),document.querySelectorAll('.bf-rq-win .off').length>=2]")
            ok(q + ": the third is ticked, the others available", w == [["3"], True] and go() == ("Demander 1 saison", False), (w, go()))
            shot(r, "requests-new-season-" + q[:4])
            r.click('.bf-rq-win [data-w="ok"]')
            r.wait_for_timeout(2500)
            x = [t for t in lst(r) if "%s:%d" % (t["Kind"], t["Id"]) == k]
            ok(q + ": asked, and it stays on the list", len(x) == 1 and x[0]["MySeasons"] == [3] and c.locator("small").inner_text() == "Demandé par toi", (x, c.inner_text()))
        # the year between brackets
        ys = lambda: set(t.split(" · ")[-1] for t in r.locator(".bf-rq-c small").all_inner_texts() if " · " in t)
        find(r, "nord (1992)")
        ok("a year between brackets: that year only", ys() == {"1992"}, r.locator(".bf-rq-c small").all_inner_texts())
        find(r, "nord (19")
        ok("a bracket being typed changes nothing", len(ys()) > 3, ys())
        # the list: type filter, name of a face, assigned to somebody else
        clean()
        for g_, b_ in ((r, {"Kind": "movie", "Id": 335984}), (r, {"Kind": "series", "Id": 1396, "Seasons": [1, 2]}), (v, {"Kind": "series", "Id": 1396, "Seasons": [4]})):
            api(g_, "POST", "", dict(b_, Lang="fr"))
        r.click(".bf-rq-bar button")
        r.wait_for_timeout(2000)
        n = lambda: (r.locator(".bf-rq-c").count(), r.inner_text(".bf-rq-body h2 span"))
        a0 = n()
        # its order: by request or by release, both ways, remembered; a day decides between titles of one year
        ks = lambda: [x.split(":")[1] for x in r.evaluate("()=>[...document.querySelectorAll('.bf-rq-c')].map(e=>e.dataset.k)")]
        so = [ks()]
        r.click('.bf-rq-so [data-a="turn"]')
        so.append(ks())
        r.click('.bf-rq-so [data-v="date"]')
        so.append(ks())
        r.click('.bf-rq-so [data-a="turn"]')
        so.append(ks())
        reload(r)
        r.evaluate("()=>{location.hash='#/search?bf=request'}")
        r.wait_for_timeout(2500)
        so.append(ks())
        on_ = r.locator('.bf-rq-so [aria-pressed="true"]').inner_text()
        NEW, OLD = ["335984", "1396"], ["1396", "335984"]   # film: newer release, asked first
        ok("sorted by request or release, either way, remembered", so == [OLD, NEW, NEW, OLD, OLD] and on_ == "Date de sortie", (so, on_))
        r.click('.bf-rq-so [data-v="added"]')
        r.click('.bf-rq-tabs [data-v="movie"]')
        a1 = (n(), r.locator('.bf-rq-c[data-k^="movie"]').count())
        r.click('.bf-rq-tabs [data-v="series"]')
        a2 = (n(), r.locator('.bf-rq-c[data-k^="series"]').count())
        r.click('.bf-rq-tabs [data-v="all"]')
        r.evaluate("()=>localStorage.setItem(ApiClient.getCurrentUserId()+'-libraryPageSize','1')")
        r.click('.bf-rq-tabs [data-v="all"]')
        p1 = (n(), r.locator(".bf-rq-c").get_attribute("data-k"), r.inner_text(".bf-rq-tl .bf-rq-pg span").replace("\u2009", ""))
        r.click('.bf-rq-ft [data-a="page"][data-v="1"]')
        p2 = (r.locator(".bf-rq-c").get_attribute("data-k"), r.inner_text(".bf-rq-tl .bf-rq-pg span").replace("\u2009", ""), r.is_disabled('.bf-rq-tl [data-a="page"][data-v="1"]'))
        r.evaluate("()=>localStorage.removeItem(ApiClient.getCurrentUserId()+'-libraryPageSize')")
        r.click('.bf-rq-tabs [data-v="all"]')
        ok("too many for a page: several, as in the libraries", p1[0] == (1, "2") and p1[2] == "1/2" and p2[1:] == ("2/2", True) and p1[1] != p2[0] and r.locator(".bf-rq-pg").count() == 0, (p1, p2))
        q0 = r.locator(".bf-rq-c .bf-rq-p").first.bounding_box()
        r.click('.bf-rq-vw [data-v="thumb"]')
        r.wait_for_timeout(600)
        q1 = r.locator(".bf-rq-c .bf-rq-p").first.bounding_box()
        reload(r)
        r.evaluate("()=>{location.hash='#/search?bf=request'}")
        r.wait_for_timeout(2500)
        q2 = r.locator(".bf-rq-c .bf-rq-p").first.bounding_box()
        ok("posters or thumbnails, remembered", abs(q0["height"] / q0["width"] - 1.5) < .01 and abs(q1["height"] / q1["width"] - .5625) < .01 and q1 == q2, (q0, q1, q2))
        r.click('.bf-rq-vw [data-v=""]')
        r.wait_for_timeout(400)
        ok("the list filters by type", a0 == (2, "2") and a1 == ((1, "1"), 1) and a2 == ((1, "1"), 1), (a0, a1, a2))
        r.hover('.bf-rq-c[data-k="movie:335984"] .bf-rq-f')
        r.wait_for_timeout(200)
        ok("pointer on a face: the name, at once", ADMIN in r.inner_text(".bf-rq-tip"), r.locator(".bf-rq-tip").count())
        r.wait_for_timeout(600)
        z = r.evaluate("""()=>{var c=document.querySelector('.bf-rq-c[data-k="movie:335984"]'),p=c.querySelector('.bf-rq-p'),s=getComputedStyle(p),b=c.querySelector('.bf-rq-bs'),o=document.querySelector('.bf-rq-c:not([data-k="movie:335984"])');return {t:s.transform,sh:/rgba?\\(/.test(s.boxShadow)&&s.boxShadow!='none',line:getComputedStyle(p,'::before').opacity,bs:getComputedStyle(b).opacity,off:getComputedStyle(o.querySelector('.bf-rq-bs')).opacity,w:c.querySelector('.bf-rq-b').offsetWidth,cb:(()=>{var e=document.createElement('i');e.style.cssText='position:fixed;width:var(--bf-cb)';document.body.appendChild(e);var w=e.offsetWidth;e.remove();return w})()}}""")
        ok("under the pointer: what the home page does", z["t"].startswith("matrix(1.06") and z["sh"] and z["line"] == "1" and z["bs"] == "1" and z["off"] == "0" and z["w"] == z["cb"], z)
        r.mouse.move(5, 5)
        r.wait_for_timeout(200)
        ok("and it goes", r.locator(".bf-rq-tip").count() == 0)
        r.click('.bf-rq-c[data-k="movie:335984"] .bf-rq-f', button="right")
        r.wait_for_selector(".bf-rq-win.people [data-u]")
        shot(r, "requests-assign")
        r.click('.bf-rq-win.people [data-u]:has(b:text-is("%s"))' % OTHER)
        r.wait_for_timeout(1800)
        x = [t for t in lst(v) if t["Id"] == 335984][0]
        ok("an administrator assigns a request", x["Mine"] and [q["Name"] for q in x["People"]] == [OTHER] and OTHER in r.inner_text(".bf-rq-t"), x)
        r.click(".bf-rq-t button")
        r.wait_for_timeout(1800)
        ok("undone: hers again", [q["Name"] for q in [t for t in lst(r) if t["Id"] == 335984][0]["People"]] == [ADMIN])
        me_, her = r.evaluate("()=>ApiClient.getCurrentUserId()"), v.evaluate("()=>ApiClient.getCurrentUserId()")
        ok("not for the others", api(v, "POST", "/movie/335984/Assign?from=%s&to=%s" % (me_, her))[0] == 403 and api(r, "POST", "/movie/335984/Assign?from=%s&to=%s" % (me_, "0" * 31 + "1"))[0] == 404)
        api(r, "POST", "/series/1396/Assign?from=%s&to=%s" % (me_, her))
        x = [t for t in lst(v) if t["Id"] == 1396][0]
        ok("two requests of one person become one", len(x["People"]) == 1 and x["MySeasons"] == [1, 2, 4], x)
        # a title's page
        r.evaluate("()=>{document.dispatchEvent(new Event('visibilitychange'))}")
        r.wait_for_timeout(1200)
        r.click('.bf-rq-c[data-k="movie:335984"] .bf-rq-l', position={"x": 40, "y": 40})
        r.wait_for_selector(".bf-rq-dc")
        r.wait_for_timeout(1500)
        z = r.evaluate("()=>({h:document.querySelector('.bf-rq-one h1').innerText,ov:document.querySelector('.bf-rq-dc .ov').innerText.length,cast:document.querySelectorAll('.bf-rq-sc.p').length,dir:document.querySelector('.bf-rq-dc dd').innerText,bd:/image.tmdb/.test(getComputedStyle(document.querySelector('.bf-rq-bd')).backgroundImage),x:document.documentElement.scrollWidth-innerWidth,l:['.bf-rq-one h1','.bf-rq-as','.bf-rq-dc','.bf-rq-sc'].map(s=>Math.round(document.querySelector(s).getBoundingClientRect().left)),by:document.querySelector('.bf-rq-by').innerText,bar:!!document.querySelector('.bf-rq-row .bf-bar,.bf-rq-row .bf-sbs')})")
        ok("a click on the poster opens the title's page", z["h"] == "Blade Runner 2049" and z["ov"] > 100 and z["cast"] > 8 and z["dir"] == "Denis Villeneuve" and z["bd"] and z["x"] <= 0 and ADMIN in z["by"], z)
        ok("everything on one edge, the row can be moved", len(set(z["l"])) == 1 and z["bar"], z)
        shot(r, "requests-film")
        r.click('.bf-rq-as [data-a="drop"]')
        r.wait_for_timeout(2500)
        ok("removed from there", r.locator('.bf-rq-as [data-a="add"]').count() == 1 and r.locator(".bf-rq-by").count() == 0)
        r.click('.bf-rq-as [data-a="add"]')
        r.wait_for_timeout(2500)
        ok("asked from there", r.locator('.bf-rq-as [data-a="drop"]').count() == 1 and len([t for t in lst(r) if t["Id"] == 335984]) == 1)
        r.evaluate("()=>document.getElementById('bf-back').click()")
        r.wait_for_timeout(1500)
        ok("back: the list", r.locator(".bf-rq-c").count() == 2 and r.locator(".bf-rq-bar:visible").count() == 1)
        r.evaluate("()=>{location.hash='#/search?bf=request&t=series-1396'}")
        r.wait_for_selector(".bf-rq-dc")
        r.wait_for_timeout(1000)
        z = r.evaluate("()=>[document.querySelectorAll('.bf-rq-sc:not(.p)').length,document.querySelectorAll('.bf-rq-sc.asked').length]")
        ok("a series: its seasons, three asked for", z[0] >= 5 and z[1] == 3, z)
        r.click('.bf-rq-as [data-a="seasons"]')
        r.wait_for_selector('.bf-rq-win [data-w="ok"]')
        r.click('.bf-rq-win [data-n="5"]')
        r.click('.bf-rq-win [data-w="ok"]')
        r.wait_for_timeout(3000)
        ok("one more from there, two people", r.locator(".bf-rq-by > div").count() == 2 and r.locator(".bf-rq-sc.asked").count() == 4)
        r.evaluate("()=>{location.hash='#/search?bf=request&t=movie-999999998'}")
        r.wait_for_timeout(2500)
        ok("a title TMDB does not have: said", "TMDB n’a plus ce titre" in r.inner_text(".bf-rq-one"), r.inner_text(".bf-rq-one"))
        r.evaluate("()=>{location.hash='#/search?bf=request'}")
        r.wait_for_timeout(1500)
        find(r, "dune")
        card(r, "Dune").locator("a.bf-rq-l").click(position={"x": 40, "y": 40})
        r.wait_for_timeout(3000)
        ok("a title of the library opens Jellyfin's page", "#/details?id=" in r.url, r.url)
        r.go_back()
        r.wait_for_timeout(2500)
        ok("its back finds the search again", r.input_value(".bf-rq-bar input") == "dune" and r.locator(".bf-rq-c").count() > 3, r.url)
        r.click('.bf-tab[data-k="req"]')
        r.wait_for_timeout(1500)
        ok("the entry of the bar: the list", r.input_value(".bf-rq-bar input") == "" and r.locator(".bf-rq-body h2").count() == 1)
        find(r, "dune")
        card(r, "Dune").locator("a.bf-rq-l").click(position={"x": 40, "y": 40})
        r.wait_for_timeout(2500)
        r.evaluate("()=>{location.hash='#/home'}")
        r.wait_for_timeout(1500)
        r.evaluate("()=>{location.hash='#/search?bf=request&t=movie-335984'}")
        r.wait_for_timeout(2500)
        r.evaluate("()=>{location.hash='#/home'}")
        r.wait_for_timeout(1500)
        r.click('.bf-tab[data-k="req"]')
        r.wait_for_timeout(2500)
        ok("left from a title, then opened again: the list", r.locator(".bf-rq.title").count() == 0 and r.input_value(".bf-rq-bar input") == "" and r.locator(".bf-rq-body h2").count() == 1, r.url)
        # languages: the display's, a device's own, titles left alone, English where TMDB has nothing
        T_ = lambda k, l="fr": api(r, "GET", "/Title/%s?lang=%s" % (k, l))[1]
        a, b_ = T_("movie/329865"), T_("movie/329865", "en-US")
        ok("title and summary in the display's language", a["Title"]["Name"] == "Premier Contact" and b_["Title"]["Name"] == "Arrival" and a["More"]["Overview"] != b_["More"]["Overview"] and "Drame" in a["More"]["Genres"], (a["Title"], b_["Title"]))
        nm = [x["Name"] for x in api(r, "GET", "/Search?q=the%20office&lang=fr")[1]]
        ok("no title in another alphabet", not [x for x in nm if any("\u3040" <= c <= "\u9fff" or "\uac00" <= c <= "\ud7af" or "\u0400" <= c <= "\u04ff" for c in x)], nm)
        dev = r.evaluate("()=>ApiClient.deviceId()")
        SET = "([d,l])=>ApiClient.ajax({type:'POST',url:ApiClient.getUrl('Blackfrost/Devices',{deviceId:d,language:l})}).then(()=>1,e=>e.status)"
        done_ = r.evaluate(SET, [dev, "es"])
        a = T_("movie/329865")
        ok("a language chosen for the device wins", a["Title"]["Name"] == "La llegada", (done_, a["Title"]))
        r.evaluate(SET, [dev, ""])
        r.evaluate(TITLES, False)
        a = T_("movie/329865")
        ok("titles not translated on the server: the title in its language, the summary in the display's", a["Title"]["Name"] == "Arrival" and "Drame" in a["More"]["Genres"], a["Title"])
        r.evaluate(TITLES, True)
        # TMDB unreachable
        r.context.route("**/Blackfrost/Requests/Search*", lambda x: x.fulfill(status=502, body=""))
        find(r, "nord")
        ok("TMDB down: said, with a way to try again", "TMDB ne répond pas" in r.inner_text(".bf-rq-body") and r.locator('.bf-rq-body [data-a="retry"]').count() == 1)
        r.context.unroute("**/Blackfrost/Requests/Search*")
        r.click('.bf-rq-body [data-a="retry"]')
        r.wait_for_timeout(3000)
        ok("it works again", r.locator(".bf-rq-c").count() > 5)
        find(r, "zzqqxxww")
        ok("no title", "Aucun titre trouvé" in r.inner_text(".bf-rq-body"))
        # Search is still Search
        r.click('.bf-tab[data-k="search"]')
        r.wait_for_timeout(2500)
        ok("Search: Jellyfin's page, untouched", r.locator(".bf-rq").count() == 0 and r.locator("#searchTextInput:visible").count() == 1 and r.evaluate("()=>document.querySelector('.bf-tab.on').dataset.k") == "search")
        r.evaluate("()=>document.getElementById('bf-back').click()")   # hidden by the settings tested above
        r.wait_for_timeout(2500)
        ok("the page was left: back on the list", "bf=request" in r.url and r.input_value(".bf-rq-bar input") == "" and r.locator(".bf-rq-body h2").count() == 1, r.url)
        ok("signed out: nothing", r.evaluate("async()=>(await fetch(ApiClient.getUrl('Blackfrost/Requests'))).status") == 401)
        ok("no script error", not r.errs and not v.errs, (r.errs, v.errs))
    finally:
        for d in (MEDIA / "Movies/BAC Nord (2021)", MEDIA / "TV/The Office (2005)/Season 01"):
            shutil.rmtree(d, ignore_errors=True)
        for q in extra:
            q.unlink(missing_ok=True)
        shutil.rmtree(MEDIA / "TV/Severance (2022)", ignore_errors=True)
        r.evaluate("()=>ApiClient.ajax({type:'POST',url:ApiClient.getUrl('Library/Refresh')})")
        clean()
        r.evaluate(TITLES, titles_)
        bv.close()
        br.close()
    for name, kw in (("small window", {"size": (900, 700)}), ("phone", {"layout": "mobile", "size": (390, 844)}), ("TV", {"layout": "tv", "size": (1920, 1080)})):
        br, r = sign_in(p, ADMIN, **kw)
        api(r, "POST", "", {"Kind": "movie", "Id": BAC, "Lang": "fr"})
        r.evaluate("()=>{location.hash='#/search?bf=request'}")
        r.wait_for_timeout(3500)
        z = r.evaluate("()=>{var c=document.querySelector('.bf-rq-c'),b=c&&c.querySelector('.bf-rq-b'),q=b&&b.getBoundingClientRect(),h=q&&document.elementFromPoint(q.left-7,q.top+q.height/2);return {n:document.querySelectorAll('.bf-rq-c').length,w:q&&q.width,hit:!!h&&(h===b||b.contains(h)),p:c.querySelector('.bf-rq-p').getBoundingClientRect().width,x:document.documentElement.scrollWidth-innerWidth,nav:!!document.querySelector('.bf-pn-s.on[href*=\"bf=request\"],.bf-slot.on[href*=\"bf=request\"]')}}")
        ok(name + ": the list, nothing sticks out", z["n"] == 1 and z["x"] <= 0 and z["nav"] and (name == "TV" or (20 < z["w"] < 30 and z["hit"])), z)
        lib = r.evaluate("async()=>(await ApiClient.getUserViews({},ApiClient.getCurrentUserId())).Items.filter(x=>x.CollectionType=='movies')[0].Id")
        r.evaluate("i=>{location.hash='#/movies?topParentId='+i+'&collectionType=movies'}", lib)
        r.wait_for_timeout(4500)
        q = r.evaluate("()=>[...document.querySelectorAll('.page:not(.hide) .card')].filter(e=>e.offsetWidth)[2].querySelector('.cardScalable').getBoundingClientRect().width+(innerWidth-document.documentElement.clientWidth)/3*(innerWidth<600)")
        ok(name + ": posters as wide as in Movies", abs(q - z["p"]) < 1, (q, z["p"]))
        r.evaluate("()=>{location.hash='#/search?bf=request'}")
        r.wait_for_timeout(2500)
        shot(r, "requests-list-" + name.replace(" ", "-"))
        r.evaluate("()=>document.querySelector('.bf-rq-c .bf-rq-l').click()")
        r.wait_for_selector(".bf-rq-dc")
        r.wait_for_timeout(2000)
        z = r.evaluate("()=>{var h=document.querySelector('.bf-rq-one h1').getBoundingClientRect(),a=document.querySelector('.bf-rq-as').getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,h.bottom<=a.top,a.bottom<innerHeight,scrollY,!!document.activeElement.closest('.bf-rq-as')]}")
        ok(name + ": a title's page", z[0] <= 0 and z[1] and z[2] and z[3] == 0 and (name != "TV" or z[4]), z)
        shot(r, "requests-film-" + name.replace(" ", "-"))
        r.go_back()
        r.wait_for_timeout(1500)
        find(r, "the office")
        ok(name + ": results", r.locator(".bf-rq-c").count() > 5 and r.evaluate("()=>document.documentElement.scrollWidth-innerWidth") <= 0)
        if name == "TV":
            r.evaluate("()=>document.querySelector('.bf-rq-c .bf-rq-l').focus()")
            r.keyboard.press("ArrowRight")
            r.wait_for_timeout(300)
            ok("TV: the remote goes from poster to poster", r.evaluate("()=>[...document.querySelectorAll('.bf-rq-c')].indexOf(document.activeElement.closest('.bf-rq-c'))") == 1, r.evaluate("()=>document.activeElement.outerHTML.slice(0,200)"))
            r.evaluate("()=>document.querySelector('[data-k=\"series:2316\"] .bf-rq-l').focus()")
            r.keyboard.press("Enter")
            r.wait_for_selector(".bf-rq-dc")
            r.wait_for_timeout(1200)
            ok("TV: OK opens its page, on the button", r.evaluate("()=>document.activeElement.dataset.a") == "seasons")
            r.keyboard.press("Enter")
        else:
            r.locator('.bf-rq-c[data-k="series:2316"] button').click()
        r.wait_for_selector(".bf-rq-win")
        r.wait_for_timeout(500)
        z = r.evaluate("()=>{var q=document.querySelector('.bf-rq-win').getBoundingClientRect(),o=document.querySelector('.bf-rq-win [data-w=ok]').getBoundingClientRect();return [q.left>=0,q.right<=innerWidth,q.top>=0,q.bottom<=innerHeight+1,o.bottom<=innerHeight]}")
        ok(name + ": the seasons fit", all(z), z)
        shot(r, "requests-seasons-" + name.replace(" ", "-"))
        if name == "TV":
            for k in ("ArrowDown", "Enter", "ArrowDown", "Enter"):
                r.keyboard.press(k)
            ok("TV: two seasons ticked with the remote", r.locator('.bf-rq-win [data-n][aria-checked="true"]').count() == 2, r.evaluate("()=>document.activeElement.innerText"))
        r.keyboard.press("Escape")
        r.wait_for_timeout(300)
        ok(name + ": Back closes, on the same button", r.locator(".bf-rq-win").count() == 0 and "bf=request" in r.url and r.evaluate("()=>document.activeElement.dataset.a") == "seasons", r.evaluate("()=>document.activeElement.outerHTML.slice(0,200)"))
        clean()
        ok(name + ": no script error", not r.errs, r.errs)
        br.close()

    print("next episode")
    bt, d = sign_in(p, ADMIN)
    eps = d.evaluate("""async()=>{var u=ApiClient.getCurrentUserId(),l=(await ApiClient.getItems(u,{Recursive:true,IncludeItemTypes:'Episode',SortBy:'SeriesSortName,ParentIndexNumber,IndexNumber'})).Items;
      for(var i=0;i<l.length-1;i++)if(l[i].RunTimeTicks>=6e9&&l[i+1].SeriesId===l[i].SeriesId)return [l[i],l[i+1]].map(x=>[x.Id,x.RunTimeTicks/1e7,x.Name]);return null}""")
    if not eps:
        print("  (skipped: needs two episodes in a row, the first of 10 minutes or more)")
    else:
        BOX = "()=>{var b=document.querySelector('.upNextContainer.upNextDialog:not(.hide):not(.upNextDialog-hidden)'),t=b&&b.querySelector('.upNextDialog-countdownText');return t&&t.style.visibility!=='hidden'?+/\\d+/.exec(t.textContent)[0]:null}"

        def episode(left):
            d.evaluate("i=>{location.hash='#/details?id='+i}", eps[0][0])
            d.wait_for_timeout(5000)
            d.locator(".btnPlay:visible, .btnReplay:visible").first.click()
            d.wait_for_selector("video", timeout=20000)
            d.wait_for_timeout(3000)
            d.evaluate("t=>{document.querySelector('video').currentTime=t}", eps[0][1] - left)
            for _ in range(60):
                if d.evaluate(BOX) is not None:
                    return time.time()
                d.wait_for_timeout(100)
            return None

        playing = "async i=>(await ApiClient.getJSON(ApiClient.getUrl('Sessions'))).some(s=>s.DeviceId===ApiClient.deviceId()&&s.NowPlayingItem&&s.NowPlayingItem.Id===i)"

        def wait_next(limit):
            t0 = time.time()
            while time.time() - t0 < limit:
                if d.evaluate(playing, eps[1][0]):
                    return True
                d.wait_for_timeout(250)
            return False
        d.evaluate("()=>__bfUser.reset()")
        t0 = episode(29)
        first = d.evaluate(BOX)
        ok("the count starts at 10 s, not at the end of the file", t0 and first in (9, 10), first)
        d.wait_for_timeout(1500)
        d.evaluate("()=>document.querySelector('video').pause()")
        d.wait_for_timeout(900)
        a = d.evaluate(BOX)
        d.wait_for_timeout(3000)
        ok("a pause holds it", d.evaluate(BOX) == a and a < 10, (a, d.evaluate(BOX)))
        d.evaluate("()=>document.querySelector('video').play()")
        ok("then the next episode plays, before the end", wait_next(14), time.time() - t0)
        ok("one episode forward, not two", d.evaluate(playing, eps[1][0]))
        d.go_back()
        d.wait_for_timeout(2500)
        d.evaluate("()=>__bfUser.set('next',4)")
        t0 = episode(29)
        ok("own delay: 4 s", t0 and d.evaluate(BOX) in (3, 4) and wait_next(9), d.evaluate(BOX))
        d.go_back()
        d.wait_for_timeout(2500)
        d.evaluate("()=>__bfUser.set('nextEnd',true)")
        t0 = episode(29)
        ok("wait for the end: Jellyfin's own count", t0 and d.evaluate(BOX) > 20 and not wait_next(8), d.evaluate(BOX))
        d.locator(".upNextDialog .btnHide").click()
        d.wait_for_timeout(1000)
        ok("Hide closes the box", d.evaluate(BOX) is None)
        d.go_back()
        d.wait_for_timeout(2000)
        d.evaluate("()=>__bfUser.reset()")
        ok("no script error", not d.errs, d.errs)
    bt.close()
    if eps:   # no transitions in the system: the box waits for the end of its fade before it starts the episode
        bt, d = sign_in(p, ADMIN, still=True)
        t0 = episode(29)
        ok("with animations off too", t0 and wait_next(16))
        bt.close()

    print("Jellyfin Desktop: reduced effects")
    # the name the app really gives (SystemComponent::getUserAgent), not a class set by the test
    b8, d = sign_in(p, ADMIN, size=(1600, 900), ua="JellyfinDesktop/2.1.0-pre2 (Winnt; x86_64) Chrome/130.0.0.0")
    # the wheel: a glide, not one jump; a touchpad's small steps stay the browser's
    d.mouse.move(700, 600)
    rec = "()=>{window.__y=[];var n=0;(function f(){window.__y.push(scrollY);if(n++<70)requestAnimationFrame(f)})()}"
    d.evaluate("()=>window.scrollTo(0,0)")
    d.wait_for_timeout(300)
    d.evaluate(rec)
    d.mouse.wheel(0, 100)
    d.wait_for_timeout(1500)
    y = sorted(set(d.evaluate("()=>window.__y")))
    ok("Jellyfin Desktop: a notch of the wheel is a glide of the same length", len(y) > 5 and abs(y[-1] - 100) < 1.5 and max(b - a for a, b in zip(y, y[1:])) < 70, y)
    d.evaluate("()=>window.scrollTo(0,0)")
    d.wait_for_timeout(300)
    z = d.evaluate("()=>{var c=document.querySelectorAll('.blurhash-canvas.lazy-hidden');var s=document.querySelector('.bf-heal');return [[].filter.call(c,x=>getComputedStyle(x).display!='none').length,s?s.offsetWidth:2,getComputedStyle(document.querySelector('header.MuiAppBar-root'),'::after').maskImage]}")
    ok("Jellyfin Desktop: nothing invisible left to draw", z[0] == 0 and z[1] <= 2 and z[2] == "none", z)
    # Home built anew on each visit: its rows are never seen over the billboard, which follows the page
    d.evaluate("""()=>{window.__F=[];window.__run=1;(function f(){var H=document.documentElement,i=document.querySelector('#indexPage:not(.hide)'),o=document.querySelector('.page:not(.hide):not(#indexPage)'),c=i&&i.querySelector('.homeSectionsContainer'),
      home=H.classList.contains('bf-home');if(c&&c.querySelector('.card')&&!c.querySelector('[data-bf-top]'))window.__F.push('rows without place');if(i&&!o&&c&&c.querySelector('.card')&&!home&&/^#\\/(home)?$/.test(location.hash))window.__F.push('rows without billboard');if(o&&!i&&home)window.__F.push('billboard behind '+(o.id||o.className));
      if(window.__run)requestAnimationFrame(f)})()}""")
    thr = d.context.new_cdp_session(d)
    thr.send("Emulation.setCPUThrottlingRate", {"rate": 5})
    for _ in range(2):
        d.evaluate("()=>document.querySelector('.bf-rail a[href*=\"collectionType=movies\"]').click()")
        d.wait_for_timeout(3500)
        d.evaluate("()=>{location.hash='#/home'}")
        d.wait_for_timeout(3500)
    thr.send("Emulation.setCPUThrottlingRate", {"rate": 1})
    z = d.evaluate("()=>{window.__run=0;return window.__F}")
    ok("Home and library: no frame with one's rows on the other's picture", not z, z[:6])
    b8.close()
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
    ok("a backlight in the accent colour, half strength", all("rgba(" + lit[0][4:-1] + ", " + a in lit[1] for a in ("0.25)", "0.14)")) and "1px" not in lit[1], lit)
    ring = d.evaluate("()=>{var s=getComputedStyle(document.querySelector('.card:hover .cardPadder'),'::before');return [s.borderTopWidth,s.borderTopColor,s.opacity,(s.maskImage||s.webkitMaskImage).slice(0,60)]}")
    ok("a 1 px line that fades towards the top", ring[0] == "1px" and lit[0][4:-1] in ring[1] and ring[2] == "1" and "gradient" in ring[3], ring)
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
    ok("preview: more than four, icons only", g.evaluate("()=>[...document.querySelectorAll('.bfs .cap span')].filter(s=>s.querySelector('svg')).length") == 4)
    shot(g, "3b-plus-de-quatre")
    save(g)
    reload(g, 8000)
    many = g.evaluate("()=>[...document.querySelectorAll('#bf-cap .bf-tab-ic')].map(a=>a.title)")
    ok("more than four: Home and Favorites as icons, named on hover", sorted(many) == ["Accueil", "Demander du contenu", "Favoris", "Recherche"], many)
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
    publish("9.1.0", broken=True)
    g.click('.bfs [data-act="check"]')
    g.wait_for_timeout(1500)
    g.click('.bfs [data-act="install"]')
    g.wait_for_timeout(2500)
    ok("wrong checksum: refused", "refusée" in g.inner_text(".bfs .box") and "Thème " + V in g.inner_text(".bfs .box"), g.inner_text(".bfs .box"))
    publish("9.1.0", plugin="9.0.0.0")
    g.click('.bfs .box button')
    g.wait_for_timeout(1500)
    ok("needs a newer plugin: said", "plugin" in g.inner_text(".bfs .box"), g.inner_text(".bfs .box"))
    publish("9.1.0")
    g.click('.bfs .box button')
    g.wait_for_timeout(2500)
    if g.locator('.bfs [data-act="install"]').count():
        g.click('.bfs [data-act="install"]')
        g.wait_for_timeout(2500)
    g.wait_for_selector(".bfs .box", timeout=15000)
    g.wait_for_timeout(1500)
    ok("installed", "Thème 9.1.0" in g.inner_text(".bfs .box") and "À jour" in g.inner_text(".bfs .box"), g.inner_text(".bfs .box"))
    shot(g, "7-mise-a-jour")
    reload(g, 8000)
    ok("the new theme is served, no restart", "9.1.0" in g.evaluate(VAR, "--bf-test"))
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
    publish("9.2.0")
    g.evaluate(run, "BlackfrostUpdateTheme")
    g.wait_for_timeout(3000)
    ok("the night installs a newer one", g.evaluate(cur) == "9.2.0", g.evaluate(cur))

    print("languages")
    settings(g)
    tab(g, "lang")
    try:   # slow with hundreds of devices, as a server that ran these tests often
        g.wait_for_selector(".bfs [data-dev]", timeout=15000)
    except Exception:
        pass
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
