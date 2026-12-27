# Blackfrost

A dark theme for Jellyfin 12.4, as a plugin with a settings page. It also shows titles and summaries in the language of each device.

## What it does

- **Theme** for every client built on Jellyfin's web interface: browsers, Jellyfin Desktop, the official Android and iOS apps, LG and Samsung TVs. Native apps (Android TV, Swiftfin, Findroid) keep their own look.
- **Settings** in Dashboard > Plugins > Blackfrost: logo, name, accent colour, corners, scroll bars, what the top and side bars show and in which order, home billboard, restart warning.
- **Try it alone first**: "Only me" gives the theme to your account; "Whole server" gives it to everyone at their next page load.
- **Theme updates without reinstalling the plugin**: the plugin reads the `theme` folder of this repository's `main` branch, checks every file against its SHA-256, and keeps earlier versions so you can go back.
- **Request content**: a page where everyone asks for films, or seasons of a series, found on TMDB. Everyone sees the list, each person changes or removes their own requests, and what arrives in the library leaves it by itself.
- **Languages**: titles and summaries from TMDb, per device, Android TV included.

## Install

1. In Jellyfin 12.4, open Dashboard > Plugins, manage the repositories and add:
   `https://raw.githubusercontent.com/matv-studio/Blackfrost/main/manifest.json`
2. Install **Blackfrost** from the list of available plugins, then restart Jellyfin.
3. Open Dashboard > Plugins > Blackfrost and choose who gets the theme. It is off until then.

Without the plugin manager: unzip the latest file of `packages/` in a folder named `Blackfrost_<version>` inside Jellyfin's `plugins` folder, then restart Jellyfin.

The settings and translations of the earlier "Boaredflix - Langues" plugin are taken over at the first start.

## Development

| Path | Content |
| --- | --- |
| `theme/` | What reaches the clients: loader, style sheet, scripts, settings page |
| `src/` | The plugin (.NET 10) |
| `tools/theme.py` | Writes `theme/theme.json` (version, checksums) |
| `tools/package.py` | Packs the plugin and lists it in `manifest.json` |
| `tests/e2e.py` | End-to-end tests in a real browser |

After any change in `theme/`, run `tools/theme.py <new version>`: a push to `main` with a higher version is an update for every server.

## Licence

MIT. Not affiliated with the Jellyfin project.
