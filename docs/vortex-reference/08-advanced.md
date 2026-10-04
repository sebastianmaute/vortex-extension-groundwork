# 08 — Advanced features

Sources: [wiki: LEGACY-Tutorial-BepInEx-Extensions-Usage](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-BepInEx-Extensions-Usage), [wiki: LEGACY-Tutorial-Common-patterns-Vortex-API-usage](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-Common-patterns-Vortex-API-usage),
[wiki: MODDINGWIKI-Developers-General-Adding-a-main-page](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Adding-a-main-page), [wiki: MODDINGWIKI-Developers-General-Building-UI-with-Vortex-and-React](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Building-UI-with-Vortex-and-React),
[wiki: LEGACY-UI-Introduction](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-UI-Introduction), [wiki: MODDINGWIKI-Users-General-Deployment-Methods](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Users-General-Deployment-Methods), `raw/vortex-api/README.md`,
`raw/vortex-api/EXAMPLES.md`, Harmony/QuickBMS `LEGACY-*` pages in the [live wiki](https://github.com/Nexus-Mods/Vortex/wiki/).

## BepInEx (Unity games)

The bundled `modtype-bepinex` extension can download, install and configure BepInEx + Unity Doorstop for you.

```js
function main(context) {
  context.requireExtension('modtype-bepinex');
  context.registerGame({ /* ... */ });
  context.once(() => {
    if (context.api.ext.bepinexAddGame !== undefined) {
      context.api.ext.bepinexAddGame({
        gameId: GAME_ID,
        autoDownloadBepInEx: true,
        architecture: 'x64',            // 'x64' (default) | 'x86' | 'unix'
        unityBuild: 'unitymono',        // 'unitymono' (has Assembly-CSharp.dll) | 'unityil2cpp' (→ BepInEx 6+)
        forceGithubDownload: true,      // Vortex 1.9.11+; Nexus package is rarely updated (recommended)
        // bepinexVersion: '5.4.21',
        // installRelPath: 'bin/x86',   // when the exe isn't at the game root
        // doorstopConfig: { doorstopType: 'default'|'none'|'unity3', ignoreDisableSwitch, redirectOutputLog,
        //                   targetAssembly, dllOverrideRelPath, validateDoorStopConfig },
        // bepinexConfigObject: {...},  // TOML-converted BepInEx.cfg; prefer shipping a BepInEx.cfg file
        // customPackDownloader: () => ({ gameId, domainId: 'site', modId: '115', fileId: '486',
        //                                archiveName: 'BepInEx_x64_5.0.1.0.zip', allowAutoInstall: true }),
        // validateBepInExConfiguration: async () => {...},
      });
    }
  });
}
```

- Re-checks/installs on every game activation and every deploy.
- Pre-defined mod types: DLLs → `BepInEx/plugins/`; archives shaped like the BepInEx root → `BepInEx/`. Users can switch
  e.g. plugins ↔ patchers in the mod panel.
- The downloaded "Bepis Injector Extensible" mod still has to be **enabled** by the user (per the docs).
- Harmony Patcher / Vortex Harmony Mod Loader / VIGO overlay are **deprecated** — use BepInEx.

## Nexus API from an extension

`await context.api.ext.nexusGetTrendingMods('fallout4')` etc. — functions prefixed `nexus*` on `api.ext`
(e.g. `nexusDownload`, `nexusGetModFiles`, `nexusGetModInfo`, `nexusOpenModPage`; full list in `INexusAPIExtension`
in vortex-api). Needs login; `await api.ext.ensureLoggedIn()` prompts if necessary.
Also: `api.emitAndAwait('nexus-download', gameId, modId, fileId)`.

## File merging during deployment

```js
context.registerMerge(
  (game, discovery) => canMerge(game, discovery),   // test
  (filePath, mergePath) => doMerge(filePath, mergePath),
  'mod-type-id');                                  // only mods of this type are merged; output has that type
```
Examples: game-dragonage (AddIns.xml), game-witcher3, Starfield (INI).

## Custom UI pages

```js
context.registerMainPage('savegame', 'Save games', SaveList, {
  id: 'mygame-saves', group: 'per-game', priority: 50,   // 2.0: saves=50, load order=30; sentence case
  hotkey: 'A',
  visible: () => selectors.activeGameId(context.api.store.getState()) === GAME_ID,
  props: () => ({ api: context.api, t: context.api.translate }),
});
```
- Groups: `dashboard`, `global`, `per-game`, `support`, `hidden`. Icons: [wiki: MODDINGWIKI-Developers-Reference-Icons](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-Reference-Icons).
- UI is React + React-Bootstrap 0.33.1 (Bootstrap 3) plus Vortex components (`MainPage`, `FlexLayout`, `Table`, …) from
  `vortex-api`. Components only re-render when React knows props changed. JSX needs a build step (see 09).
- 2.0 adds `isClassicOnly` / `isModernOnly` / `mdi` options for pages and actions (modern layout).
- Other registrations: `registerAction`, `registerDialog`, `registerSettings`, `registerDashlet`, `registerTableAttribute`,
  `registerTest`, `registerHealthCheck`, `registerToDo`, `registerMigration`, `registerGameVersionProvider`,
  `registerStartHook`, `registerProfileFile` — see `IExtensionContext` in `raw/vortex-api/api-excerpts.d.ts`.

## Deployment methods (affects compatibility)

| Method | Notes |
|---|---|
| Hardlink (default) | Staging and game mod folder must be on the **same NTFS partition**. No performance cost. |
| Symlink | Cross-partition; may need admin; some games reject symlinks (Bethesda titles, No Man's Sky, Factorio, State of Decay). Disable with `compatible: { symlinks: false }`. |
| Move | Fallback; moves real files, leaves `.lnk` in staging. |

## QuickBMS

Vortex 1.4+ integrates QuickBMS (extract / reimport / reimport2 / write / list) for games with packed/encrypted archives
(used for RE2 and DMC5). Niche — see wiki [LEGACY-Tutorial-QuickBMS](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-QuickBMS) and [LEGACY-Feature-QuickBMS-Integration-Overhaul](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Feature-QuickBMS-Integration-Overhaul).

## Per-mod health checks (2.2+)

`context.registerHealthCheck(check)` with an `IModHealthCheck` `{ id, gameId, name, description, category:
types.HealthCheckCategory.Mods, severity, triggers: [types.HealthCheckTrigger.ModsChanged, …Manual], checkMod: async
(api, mod) => IHealthCheckResult }`. Result: `{ checkId, status: 'passed'|'warning'|…, severity, message, details?,
executionTime, timestamp }`. Example: `raw/examples/game-xrebirth/src/diagnostic.ts`.

## Example extensions worth reading

Modern reference (TS, `queryArgs`, `declareInstallers`, health checks, tests): **game-xrebirth** (local copy in
`raw/examples/game-xrebirth/`; build entry is `src/index.ts` — ignore the stale `src/index.js`).
Simple: game-darksouls (local copy in `raw/examples/`), game-grimrock, game-rimworld, game-kenshi.
Community extensions already installed on this PC (`%APPDATA%\Vortex\plugins`): Crimson Desert, Manor Lords,
Kingdom Come Deliverance II, Anno 117, Cyberpunk 2077, Starfield, … — real-world 2.x-era patterns.
Multi-type / load order / events: game-baldursgate3, game-stardewvalley, game-witcher3, game-morrowind,
Oblivion Remastered (UE5, UE4SS auto-download, stop patterns), Ready Or Not (prefix load order), Valheim (BepInEx).
Bundled ones live in `Nexus-Mods/Vortex` → `extensions/games/` (the old `vortex-games` repo is **archived**).
