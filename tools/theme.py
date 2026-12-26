#!/usr/bin/env python3
"""Writes theme/theme.json: version, date, checksums.

  tools/theme.py 1.1.0    new version (a push to main then reaches every server)
  tools/theme.py --check  CI: the checksums are right, and the version went up if a file changed
"""
import datetime, hashlib, json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
T = ROOT / "theme"


def files():
    return {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(T.iterdir()) if p.name != "theme.json"}


def key(v):
    return tuple(int(x) for x in v.split("."))


arg = sys.argv[1] if len(sys.argv) > 1 else "--check"
old = json.loads((T / "theme.json").read_text()) if (T / "theme.json").exists() else None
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
