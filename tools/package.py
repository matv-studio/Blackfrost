#!/usr/bin/env python3
"""The plugin catalogue read by Jellyfin's plugin manager: manifest.json and packages/blackfrost_<version>.zip.

  dotnet build src/Jellyfin.Plugin.Blackfrost -c Release
  tools/package.py            packs that build and lists it in manifest.json (notes: docs/RELEASE_NOTES.md)
  tools/package.py --check    CI: every package listed is there with the right checksum, and the newest is this version

A version already listed is never packed again: servers that have it would refuse or miss the change.
"""
import datetime, hashlib, json, pathlib, re, sys, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = "https://raw.githubusercontent.com/matv-studio/Blackfrost/main/"
MANIFEST = ROOT / "manifest.json"
SRC = ROOT / "src/Jellyfin.Plugin.Blackfrost"
meta = json.loads((ROOT / "package/meta.json").read_text())
version = re.search(r"<AssemblyVersion>([^<]+)", (SRC / "Jellyfin.Plugin.Blackfrost.csproj").read_text())[1]
data = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else None


def md5(p):
    return hashlib.md5(p.read_bytes()).hexdigest()


if "--check" in sys.argv:
    versions = data[0]["versions"]
    if versions[0]["version"] != version:
        sys.exit("manifest.json does not list %s: run tools/package.py" % version)
    for v in versions:
        if md5(ROOT / v["sourceUrl"].removeprefix(RAW)) != v["checksum"]:
            sys.exit("wrong checksum: " + v["version"])
    print("catalogue ok:", ", ".join(v["version"] for v in versions))
    sys.exit()

if data and any(v["version"] == version for v in data[0]["versions"]):
    sys.exit("%s is already listed: raise the version first" % version)
out = ROOT / "packages" / ("blackfrost_%s.zip" % version)
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:   # at the root: Jellyfin unpacks it in the plugin's folder
    z.write(SRC / "bin/Release/net10.0/Jellyfin.Plugin.Blackfrost.dll", "Jellyfin.Plugin.Blackfrost.dll")
    z.write(ROOT / "package/plugin.png", "plugin.png")
entry = {
    "version": version,
    "changelog": (ROOT / "docs/RELEASE_NOTES.md").read_text().strip(),
    "targetAbi": meta["targetAbi"],
    "sourceUrl": RAW + "packages/" + out.name,
    "checksum": md5(out),
    "timestamp": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
}
head = {k: meta[k] for k in ("guid", "name", "description", "overview", "owner", "category")}
MANIFEST.write_text(json.dumps([{**head, "imageUrl": RAW + "package/plugin.png", "versions": [entry] + (data[0]["versions"] if data else [])}], indent=2, ensure_ascii=False) + "\n")
print("packed", version, entry["checksum"])
