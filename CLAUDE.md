# Blackfrost

Jellyfin 12.4 plugin: theme with settings, theme updates from `main`, titles and summaries per device.

## Reprise
1. Lire `docs/ETAT.md` (où on en est, prochaines étapes) puis `docs/DECISIONS.md`.
2. Compiler : `dotnet build src/Jellyfin.Plugin.Blackfrost -c Release` (.NET 10).
3. Essais : Jellyfin de test lancé avec `BLACKFROST_SOURCE=http://localhost:8099`, puis `tests/e2e.py`.

## Règles
- Branche unique : `main`. Tout ce qui y arrive avec une version de thème plus haute part chez tous les serveurs.
- Après une modification de `theme/` : `python3 tools/theme.py <version>`, la CI refuse sinon.
- Un réglage du thème vit dans le thème (`settings.js` l'écrit, les scripts le lisent dans `window.__bfCfg`) : pas de nouveau plugin nécessaire. Une fonction serveur demande une nouvelle version du plugin ; monter alors `minPlugin` dans `theme.json` si le thème en dépend.
- Nouvelle version du plugin : monter la version (csproj, `package/meta.json`, `install.sh`), écrire `docs/RELEASE_NOTES.md` en anglais, compiler, puis `python3 tools/package.py`. La pousser sur `main` la publie : accord de l'utilisateur d'abord.
- Auteur des commits : `matv <285979032+matv-studio@users.noreply.github.com>` (auteur et committer). Jamais `matv@users.noreply.github.com` : cette adresse appartient au compte GitHub d'une autre personne. Messages en anglais. Versions du plugin : préparées en brouillon, publiées par l'utilisateur.
- Aucune donnée personnelle ni secret dans le dépôt.
