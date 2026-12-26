#!/usr/bin/env bash
# Installs Blackfrost on a Jellyfin 12.4 server installed from the Debian/Ubuntu package, then restarts Jellyfin.
# Run on the server, from any folder:   sudo bash /path/to/Blackfrost/install.sh
set -euo pipefail

VERSION="1.0.0.0"
DLL="Jellyfin.Plugin.Blackfrost.dll"
PLUGINS="/var/lib/jellyfin/plugins"

[ "$(id -u)" -eq 0 ] || { echo "Lancer avec sudo : sudo bash \"$0\""; exit 1; }
cd "$(dirname "$(readlink -f "$0")")"
[ -f "$DLL" ] || { echo "$DLL introuvable à côté du script"; exit 1; }
id jellyfin >/dev/null 2>&1 || { echo "Utilisateur « jellyfin » introuvable : installation Jellyfin non standard"; exit 1; }
[ -d "$PLUGINS" ] || { echo "$PLUGINS introuvable"; exit 1; }

find "$PLUGINS" -maxdepth 1 -type d -name 'Blackfrost_*' ! -name "Blackfrost_$VERSION" -exec rm -rf {} +
install -d -o jellyfin -g jellyfin "$PLUGINS/Blackfrost_$VERSION"
for f in "$DLL" meta.json plugin.png; do
  install -m 0644 -o jellyfin -g jellyfin "$f" "$PLUGINS/Blackfrost_$VERSION/$f"
done
systemctl restart jellyfin
echo "Blackfrost $VERSION installé. Jellyfin redémarre : Tableau de bord > Extensions > Blackfrost."
