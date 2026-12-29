#!/usr/bin/env python3
"""Writes theme/theme.json: version, date, checksums.

  tools/theme.py 1.1.0    new version (a push to main then reaches every server)
  tools/theme.py --check  CI: the checksums are right, and the version went up if a file changed
"""
import datetime, hashlib, json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
T = ROOT / "theme"


def files():
    return {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(T.iterdir()) if p.name != "theme.json"}


def key(v):
    return tuple(int(x) for x in v.split("."))


def old_engines():
    """Jellyfin Media Player (Chromium 83 to 87) and older TVs: one selector they do not know and the whole rule is lost."""
    bad = []
    css = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group()), (T / "blackfrost.css").read_text(), flags=re.S)
    line = lambda i: css.count("\n", 0, i) + 1
    for m in re.finditer(r":is\(|:where\(|(?<![-\w])inset\s*:|(?<![-\w])aspect-ratio\s*:", css):
        if not css[css.rindex("}", 0, m.start()):m.start()].strip("} \n").startswith(".bf-wall-col img"):
            bad.append("line %d: %s" % (line(m.start()), m.group()))
    for m in re.finditer(r"([^{}]*:has\([^{}]*)\{", css):
        flat, depth, cur = [], 0, ""
        for c in m.group(1):
            depth += (c == "(") - (c == ")")
            if c == "," and depth == 0:
                flat.append(cur)
                cur = ""
            else:
                cur += c
        if any(":has(" not in x for x in flat + [cur]):
            bad.append("line %d: :has in a list with other selectors" % line(m.end()))
    for p in sorted(T.glob("*.js")):
        for n, x in enumerate(p.read_text().split("\n"), 1):
            for m in re.finditer(r":is\(|:where\(|[{;]inset:|[{;]aspect-ratio:|\?\.[a-zA-Z(\[]|\?\?|\.replaceAll\(|\|\|=|&&=|\.at\(|structuredClone", re.sub(r"(^|\s)//.*", "", x)):
                bad.append("%s line %d: %s" % (p.name, n, m.group()))
    return bad


arg = sys.argv[1] if len(sys.argv) > 1 else "--check"
old = json.loads((T / "theme.json").read_text()) if (T / "theme.json").exists() else None
if old_engines():
    sys.exit("unknown to older engines (each rule needs a plain one beside it):\n  " + "\n  ".join(old_engines()))
if arg == "--check":
    if old is None or old["files"] != files():
        sys.exit("theme.json is out of date: run tools/theme.py <version>")
    was = subprocess.run(["git", "show", "HEAD^:theme/theme.json"], cwd=ROOT, capture_output=True, text=True)
    if was.returncode == 0:
        before = json.loads(was.stdout)
        if before["files"] != old["files"] and key(old["version"]) <= key(before["version"]):
            sys.exit("the theme changed: its version must go up")
    print("theme", old["version"], "ok")
else:
    key(arg)
    data = {"version": arg, "date": datetime.date.today().isoformat(), "minPlugin": (old or {}).get("minPlugin", "1.0.0.0"), "files": files()}
    (T / "theme.json").write_text(json.dumps(data, indent=2) + "\n")
    print("theme", arg, len(data["files"]), "files")
