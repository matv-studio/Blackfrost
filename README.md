# Blackfrost

A dark theme for Jellyfin 12.4, as a plugin with a settings page. It also shows titles and summaries in the language of each device.

## What it does

- **Theme** for every client built on Jellyfin's web interface: browsers, Jellyfin Desktop, the official Android and iOS apps, LG and Samsung TVs. Native apps (Android TV, Swiftfin, Findroid) keep their own look.
- **Settings** in Dashboard > Plugins > Blackfrost: logo, name, accent colour, corners, scroll bars, what the top and side bars show and in which order, home billboard, restart warning.
- **Try it alone first**: "Only me" gives the theme to your account; "Whole server" gives it to everyone at their next page load.
- **Theme updates without reinstalling the plugin**: the plugin reads the `theme` folder of this repository's `main` branch, checks every file against its SHA-256, and keeps earlier versions so you can go back.
- **Languages**: titles and summaries from TMDb, per device, Android TV included.

## Install (Debian or Ubuntu package of Jellyfin 12.4)

1. Unzip the package on the server.
2. `sudo bash Blackfrost/install.sh`
3. Open Dashboard > Plugins > Blackfrost and choose who gets the theme. It is off until then.

The settings and translations of the earlier "Boaredflix - Langues" plugin are taken over at the first start.

## Development

| Path | Content |
| --- | --- |
| `theme/` | What reaches the clients: loader, style sheet, scripts, settings page |
| `src/` | The plugin (.NET 10) |
| `tools/theme.py` | Writes `theme/theme.json` (version, checksums) |
| `tests/e2e.py` | End-to-end tests in a real browser |

After any change in `theme/`, run `tools/theme.py <new version>`: a push to `main` with a higher version is an update for every server.

## Licence

MIT. Not affiliated with the Jellyfin project.
