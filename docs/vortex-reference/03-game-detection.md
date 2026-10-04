# 03 — Game detection

Sources: [wiki: MODDINGWIKI-Developers-General-Game-detection](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Game-detection), [wiki: LEGACY-Tutorial-Game-detection](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-Game-detection)
(adds the Xbox launcher code), `raw/vortex-api/api-excerpts.d.ts` (`GameStoreHelper`, `queryArgs`).

## Three ways to detect, best first

1. **`queryArgs`** in `registerGame` (see 02): declarative, multi-store, no code. Takes precedence over `queryPath`;
   picks the lowest-priority store hit (GOG 15 < Steam 40 < EA 50 < Ubisoft 55 < Epic 60 < Xbox 105; override with `prefer`).
2. **`queryPath` + `util.GameStoreHelper`**:
   ```js
   function findGame() {
     return util.GameStoreHelper.findByAppId([STEAMAPP_ID, GOGAPP_ID, EPIC_ID, MS_APPID])
       .then(game => game.gamePath);
   }
   ```
   Searches all stores unless a store id is passed (`findByAppId('211420', 'steam')`). Store ids: `steam`, `gog`,
   `epic`, `origin`, `uplay`, `xbox` (plus `registry` in `queryArgs`). `findByName` matches `^name$` against the store's
   display name — prefer `findByAppId`. Rejects with `GameEntryNotFound` when nothing matches.
   ⚠️ `util.steam.*` / `util.epicGamesLauncher.*` (seen in older extensions) are deprecated in 2.8, removed in 2.10.
   Also: `findByName(name, storeId?)`, `find({ steam: [...], gog: [...] })`, `registryLookup('HIVE:key:value')`,
   `isGameInstalled(id, storeId?)`, `identifyStore(gamePath)`, `launchGameStore(api, storeId, params?, askConsent?)`.
   Returns an `IGameStoreEntry` `{ appid, name, gamePath, gameStoreId, priority?, lastUpdated?, lastUser? }`.
   Supported stores per docs: Steam, GOG, Epic, Origin/EA, UPlay, Xbox/Windows Store (+ registry). **Not Amazon.**
3. **Registry via `winapi-bindings`** (manual fallback):
   ```js
   const winapi = require('winapi-bindings');
   function findGame() {
     try {
       const instPath = winapi.RegGetValue('HKEY_LOCAL_MACHINE',
         'SOFTWARE\\WOW6432Node\\GOG.com\\Games\\' + GOGAPP_ID, 'PATH');
       if (!instPath) throw new Error('empty registry key');
       return Promise.resolve(instPath.value);
     } catch (err) {
       return util.GameStoreHelper.findByAppId([STEAMAPP_ID, GOGAPP_ID]).then(g => g.gamePath);
     }
   }
   ```

`requiredFiles` is what confirms a candidate folder; detection only proposes it.

## Finding store IDs

| Store | ID form | How to find | Install path |
|---|---|---|---|
| **Steam** | numeric, e.g. `629730` | [steamdb.info](https://steamdb.info/apps/); store URL `/app/<id>/`; `steamapps/appmanifest_<id>.acf` → `"appid"`. Editions can have separate IDs. | `.acf` `installdir` under `steamapps/common` |
| **GOG** | numeric, e.g. `1133514031` | [gogdb.org](https://www.gogdb.org); key names under `HKLM\SOFTWARE\WOW6432Node\GOG.com\Games` | `PATH` value of that key |
| **Epic** | codename (`AppName`), e.g. `Stellula` | No public DB — needs an owner. Launcher → tile menu → create shortcut → Properties → URL `com.epicgames.launcher://apps/<AppName>?…`. If the URL is `<namespace>%3A<itemId>%3A<app>`, read `AppName` from the manifest instead. Sometimes guessable from store-page network requests. | `HKLM\SOFTWARE\WOW6432Node\Epic Games\EpicGamesLauncher` → `AppDataPath` → `Manifests\*.item` (JSON): `AppName`, `InstallLocation`, `LaunchExecutable` |
| **Origin / EA** | e.g. `OFB-EAST:52209` | `C:\ProgramData\Origin\LocalContent\<game>\*.mfst` → `&id=` (decode `%3a` → `:`). DLCs have their own `.mfst`. | `dipinstallpath` in the `.mfst` |
| **Xbox / MS Store** | package name, e.g. `VersusEvil.PillarsofEternity2-PC` | Enable mods in the Xbox app first (context menu next to Play), else files aren't even readable. Then `C:\Program Files\ModifiableWindowsApps\<game>\appxmanifest.xml` → `<Identity Name=…>`; exe + starter id in `<Application Id="App" Executable=…>`. Registry route: `HKCR\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\Repository\Families\<pkg>` → full name → `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModel\StateRepository\Cache\Package\Index\PackageFullName\<full>` → index → `…\Package\Data\<index>\MutableLocation` | `MutableLocation` |
| **Ubisoft Connect** | numeric, e.g. `80` | `HKLM\SOFTWARE\WOW6432Node\Ubisoft\Launcher\Installs\<id>`; title at `HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\UPlay Install <id>` → `DisplayName`. Exe name not discoverable programmatically. | `InstallDir` |
| **Amazon Games** | `amzn1.adg.product.<uuid>` | `%LOCALAPPDATA%\Amazon Games\Data\Games\Sql\GameInstallInfo.sqlite` (SQLite). ✅ **Still not supported** — Vortex (2026-10 source) has store implementations only for Steam, GOG, Epic, Origin, Uplay, Xbox. Use a `registry`/custom `queryPath` fallback or manual path. | same table |

## Xbox launch handling

MS Store games must be launched through the Xbox launcher when Vortex can't read the exe:

```js
async function requiresLauncher(gamePath, store) {
  try {
    await fs.statAsync(path.join(gamePath, EXE_NAME));   // readable → launch directly
  } catch (err) {
    return { launcher: 'xbox', addInfo: { appId: MS_APPID, parameters: [{ appExecName: 'App' }] } };
  }
}
// registerGame({ ..., requiresLauncher })
```

For Steam games that must start via Steam: `requiresLauncher: (p, store) => store === 'steam' ? Promise.resolve({ launcher: 'steam' }) : Promise.resolve(undefined)`
(Dark Souls example). Alternatively set `environment.SteamAPPId` so the exe can run directly.
