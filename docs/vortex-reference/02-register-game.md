# 02 — `registerGame` (IGame) and tools (ITool)

Sources: `raw/vortex-api/api-excerpts.d.ts` (authoritative field docs), `raw/vortex-api/README.md`,
[wiki: MODDINGWIKI-Developers-General-Creating-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Creating-a-game-extension), [wiki: LEGACY-General-Creating-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-General-Creating-a-game-extension),
[wiki: LEGACY-Tutorial-FBLO-API-Non-file-based-games](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-FBLO-API-Non-file-based-games), `raw/examples/game-darksouls.index.js`.

## Minimal modern registration

Per the vortex-api README only `id`, `name`, `executable`, `requiredFiles`, `queryModPath` are required.
`queryArgs` lets Vortex find the game in every store **without** writing a `queryPath`/`findGame` function.

```js
context.registerGame({
  id: GAME_ID,                         // Nexus Mods domain, e.g. nexusmods.com/<id>
  name: 'My Game',
  mergeMods: true,
  logo: 'gameart.jpg',          // 2:3, 400×600 (see 01)
  executable: () => 'MyGame.exe',
  requiredFiles: ['MyGame.exe'],
  queryModPath: () => 'Mods',          // relative to game root; '.' = game root
  queryArgs: {
    steam: [{ id: STEAMAPP_ID }],      // also accepts a bare string or { name: 'My Game' }
    gog:   [{ id: GOGAPP_ID }],
    epic:  [{ id: EPIC_CODENAME }],
    xbox:  [{ id: 'Publisher.MyGame' }],
    registry: [{ id: 'HKEY_LOCAL_MACHINE:Software\\MyGame:InstallPath' }],   // hive:key:value
  },
  setup: (discovery) => prepareForModding(context.api, discovery),
  environment: { SteamAPPId: STEAMAPP_ID },   // string!
  details: {
    steamAppId: +STEAMAPP_ID,          // numeric in current examples
    gogAppId: GOGAPP_ID,
    nexusPageId: GAME_ID,
    hashFiles: ['MyGame.exe'],         // used to identify the game version by hashing
  },
});
```

How `queryArgs` resolves (verified in `storeLookup.ts` / `discovery.ts`, see `raw/vortex-repo/src-excerpts/`):
- **`queryArgs` wins over `queryPath`** — if `queryArgs` is set, `queryPath` is never called.
- Each entry: `string` (= `{ id }`), `IStoreQuery = { id?, name?, prefer? }`, or an array. Needs `id` or `name`.
- `registry` entries: `id` = `'HIVE:path:value'`, hive one of `HKEY_LOCAL_MACHINE|HKEY_CURRENT_USER|HKEY_CLASSES_ROOT|
  HKEY_USERS|HKEY_CURRENT_CONFIG`; the value must be `REG_SZ`.
- Every hit whose path exists is a candidate. **Lowest priority wins**; the store the game was previously discovered
  in always wins (priority 0). Default store priorities: **GOG 15, Steam 40, EA/Origin 50, Ubisoft 55, Epic 60,
  Xbox 105**, registry 100. **`prefer` replaces the store's priority** for that query (e.g. `prefer: 1` to favour it);
  later entries in an array get +0.001 each.
- Only 3 of 86 bundled games use `queryArgs` (Fallout 4, Skyrim SE, X Rebirth); 73 still use `queryPath`. Both are
  supported; `queryArgs` is the newer, simpler path.

## IGame fields (game-specific)

| Field | Notes |
|---|---|
| `id` | Nexus Mods domain name. |
| `name` | Display name. |
| `queryModPath(gamePath)` | Default mod folder; relative → relative to game dir. `() => '.'` for game root. |
| `queryArgs` | Per-store discovery queries (above). Alternative to `queryPath`. |
| `queryPath()` (from ITool) | Return path string or `IGameStoreEntry` (or a promise). Must be fast and definitive. If neither this nor `queryArgs`, the user must set the path manually. |
| `mergeMods` | `true`: all mods' files go straight into the mod path. `false`: each mod gets its own subfolder (named after the mod). **Function `(mod) => string`**: per-mod subfolder name — used for prefix-based load ordering (e.g. `AAA-modid`). Use `true` when mods are usually packaged with their own subfolder already. |
| `setup(discovery)` | Runs **every time before the game mode is activated**. Create folders, check dependencies. A rejection blocks managing the game. |
| `requiresLauncher(gamePath, store?)` | Return `{ launcher: <storeId>, addInfo? }` to launch through a store. Steam: no addInfo. Epic: addInfo = app id string. Xbox: `{ appId, parameters: [{ appExecName: 'App' }] }` (Id from `<Application Id=…>` in appxmanifest.xml). Return `undefined` to launch directly. |
| `getGameVersion(gamePath, exePath)` | Custom version resolution when the exe's version attribute is wrong (early-access games). |
| `supportedTools` | `ITool[]` (below). |
| `details` | Free-form metadata. Known keys: `steamAppId`, `gogAppId`, `epicAppId`, `nexusPageId`, `hashFiles`, `stopPatterns` (see 04). |
| `environment` | Env vars when launching. `SteamAPPId` (string) lets a Steam game start from the exe without the Steam client launching it. |
| `compatible` | Feature gates, e.g. `{ symlinks: false }`. IDs undocumented. |
| `requiresCleanup` | Remove empty dirs during deployment. Defaults false if `mergeMods: true`, true otherwise. |
| `directoryCleaning` | `'tag'` (default: only dirs Vortex created) or `'all'`. |
| `mergeArchive(filePath)` | Merge same-path archives instead of priority-wins (needs repack support). |
| `overrides` | Game ids this extension supersedes when found in the same location (total conversions). |
| `deploymentGate()` | Promise awaited before *automatic* deployment (slow/interactive deploys). |
| `contributed`, `final`, `version` | Metadata. |
| Vortex-filled — **don't implement** | `getModPaths`, `getInstalledVersion`, `modTypes`, `extensionPath`. |

## ITool fields (also the base of IGame)

| Field | Notes |
|---|---|
| `id`, `name` | Required. |
| `shortName` | < 8 chars recommended. |
| `logo` | Image path (see art conflict in 01). |
| `executable(discoveredPath?)` | Relative exe path. Evaluated **once at startup**, synchronous. |
| `requiredFiles` | All must exist to accept a folder. Use as few as possible, unique to this game; **prefer data files over exes** (cross-platform); directories allowed; relative paths define the base dir. |
| `queryPath` | Optional discovery for the tool. |
| `parameters` | Launch args. |
| `environment` | Extra env vars. |
| `relative` | Tool lives inside the game folder. |
| `shell` | Run in a shell. |
| `exclusive` | Block other tools while running. |
| `detach` | Launch outside Vortex's process tree. |
| `defaultPrimary` | Use as primary launcher if installed (unless user chose another). |
| `onStart` | `'hide' | 'hide_recover' | 'close'` Vortex when tool starts. |

Tools appear on the Starter dashlet next to the game launch button.

```js
const tools = [{
  id: 'skse64', name: 'Skyrim Script Extender 64', shortName: 'SKSE',
  executable: () => 'skse64_loader.exe', requiredFiles: ['skse64_loader.exe'],
  relative: true, exclusive: true, defaultPrimary: true,
}];
// registerGame({ ..., supportedTools: tools })
```

## Other patterns

- **Class-style registration** (bundled Dark Souls): `context.registerGame(new DarkSouls(context))` where the class defines
  the same fields/methods. Equivalent to an object literal.
- **Multiple games** from one extension: call `registerGame` once per variant.
- **Absolute paths are a review failure** — always relative to the discovered game path.
