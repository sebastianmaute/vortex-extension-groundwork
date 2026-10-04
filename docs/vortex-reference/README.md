# Vortex Game Extension — Local Reference

Built 2026-10-04 by crawling the Nexus-Mods/Vortex wiki (git commit `c68de02`, 2025-11-05) from
*Creating a game extension*, then following its outbound links to the `vortex-api` type definitions
(`Nexus-Mods/vortex-api` @ `6b9040d`, 2026-07-14, v2.3.0-beta.1) and the current bundled extensions in `Nexus-Mods/Vortex`.
Gaps then closed by reading the **Vortex source** (`Nexus-Mods/Vortex` @ `826298d`, 2026-10-03; installed Vortex here: **2.7.2**).
Facts marked ✅ in the topic files are verified against that source.

> **Biggest finding:** the wiki predates **Vortex 2.x**. Types moved to npm `@nexusmods/vortex-api`; `registerGame`
> gained `queryArgs` (store discovery with no code); there's a declarative `declareInstallers` helper; `vortex-games` is
> archived and bundled extensions live in `Nexus-Mods/Vortex/extensions/games`. Where they conflict, the topic files
> prefer the type definitions over the wiki and flag the conflict.

## Topic guides (read these)

| # | File | Covers |
|---|---|---|
| 01 | [01-extension-basics.md](01-extension-basics.md) | Folder locations, info.json, game art, init/`context`/`once`/`optional`, vortex-api naming, promises |
| 02 | [02-register-game.md](02-register-game.md) | Every `IGame` and `ITool` field, `queryArgs`, `requiresLauncher`, `mergeMods` function |
| 03 | [03-game-detection.md](03-game-detection.md) | `GameStoreHelper`, registry, store-ID lookup table (Steam/GOG/Epic/EA/Xbox/Ubisoft/Amazon), Xbox launch |
| 04 | [04-installers-and-mod-types.md](04-installers-and-mod-types.md) | Install pipeline, stop patterns, `registerInstaller`, instruction types, `declareInstallers`, `registerModType`, override file, zip repack, FOMOD |
| 05 | [05-setup-notifications-dialogs.md](05-setup-notifications-dialogs.md) | `setup`, folder creation, dependency warnings, `showDialog` options |
| 06 | [06-load-order.md](06-load-order.md) | `registerLoadOrder`, validate/serialize/deserialize timing, UE prefix ordering |
| 07 | [07-events.md](07-events.md) | Event model, the events/commands a game extension actually uses |
| 08 | [08-advanced.md](08-advanced.md) | BepInEx, Nexus API, `registerMerge`, UI pages, deployment methods, QuickBMS, example extensions |
| 09 | [09-build-test-publish.md](09-build-test-publish.md) | JS vs TS project, 2.x tooling (pnpm/Rolldown), testing, review failures, packaging, publishing |

## Raw sources (verbatim)

| Path | Contents |
|---|---|
| [Live wiki](https://github.com/Nexus-Mods/Vortex/wiki/) (not copied) | The guides cite 50 wiki pages (Developer, How-to, LEGACY developer pages, user pages on installers, deployment and load order) by link. Snapshot used: wiki commit `c68de02` (2025-11-05) — reproduce with `git clone https://github.com/Nexus-Mods/Vortex.wiki.git && git -C Vortex.wiki checkout c68de02`. Page index: [_Sidebar](https://github.com/Nexus-Mods/Vortex/wiki/_Sidebar). Not stored here because the wiki has no stated license. |
| [raw/vortex-api/](raw/vortex-api/) | Current docs from the monorepo's `packages/vortex-api` (`README`, `MIGRATION` incl. React 18 + `util.steam` deprecation, `EVENTS`, `EXAMPLES`, `CHANGELOG`, `bluebird.md`), plus `api-excerpts.d.ts` (verbatim types from the archived repo, v2.3.0-beta.1). |
| [raw/vortex-repo/](raw/vortex-repo/) | Vortex repo docs (`game-art-assets.md`, `repo-layout.md`) and `src-excerpts/`: `extensionRequire.ts`, `installerHelpers.ts`, `IInstallerSpec.ts`, `IInstallResult.ts`, `storeQuery.ts`, `storeLookup.ts`, InstallManager/discovery excerpts, store and core-installer priorities. |
| [raw/probe/](raw/probe/) | Runtime probe report from the installed Vortex 2.7.2 (probe source: `probe/` at project root). |
| [raw/examples/](raw/examples/) | `game-xrebirth/` (modern reference: TS, `queryArgs`, `declareInstallers`, health checks, tests) and `game-darksouls` (small classic example). |

Wiki links point at the live pages, which may have changed since snapshot `c68de02`.

## Starter `index.js` (2.x style, plain JS)

```js
const path = require('path');
const { fs, util } = require('@nexusmods/vortex-api');   // 'vortex-api' resolves to the same object (see 01)

const GAME_ID = 'nexusdomain';
const STEAMAPP_ID = '000000';
const MOD_PATH = path.join('Game', 'Content', 'Paks', '~mods');

async function setup(api, discovery) {
  await fs.ensureDirWritableAsync(path.join(discovery.path, MOD_PATH));
}

function testMod(files, gameId) {
  const supported = gameId === GAME_ID && files.some(f => path.extname(f).toLowerCase() === '.pak');
  return Promise.resolve({ supported, requiredFiles: [] });
}

// Archive entries may use '/' or '\' — accept both (as bundled game-xrebirth does).
const isDir = (f) => f.endsWith('/') || f.endsWith('\\');

function installMod(files) {
  const pak = files.find(f => path.extname(f).toLowerCase() === '.pak');
  const root = path.dirname(pak);
  const isUnderRoot = (f) => root === '.' ||
    (f.startsWith(root) && (f.charAt(root.length) === '/' || f.charAt(root.length) === '\\'));
  const instructions = files
    .filter(f => !isDir(f) && isUnderRoot(f))
    .map(f => ({ type: 'copy', source: f, destination: root === '.' ? f : f.substring(root.length + 1) }));
  return Promise.resolve({ instructions });
}

function main(context) {
  context.registerGame({
    id: GAME_ID,
    name: 'Full Title',
    mergeMods: true,
    logo: 'gameart.jpg',          // 2:3, 400×600 (see 01)
    executable: () => 'Game.exe',
    requiredFiles: ['Game.exe'],
    queryModPath: () => MOD_PATH,
    queryArgs: { steam: [{ id: STEAMAPP_ID }] },
    setup: (discovery) => setup(context.api, discovery),
    environment: { SteamAPPId: STEAMAPP_ID },
    details: { steamAppId: +STEAMAPP_ID, nexusPageId: GAME_ID },
  });
  context.registerInstaller(`${GAME_ID}-pak`, 25, testMod, installMod);
  return true;
}

module.exports = { default: main };
```

## Resolved questions (2026-10-04, from the Vortex source)

| Question | Answer | Evidence |
|---|---|---|
| `vortex-api` vs `@nexusmods/vortex-api`? | Both resolve to the same API proxy | `raw/vortex-repo/src-excerpts/extensionRequire.ts` |
| Installer priority direction? | **Lower number first.** FOMOD 10/20, fallback 1000 | `InstallManager.excerpts.ts`, `core-installer-priorities.txt` |
| `util.declareInstallers` at runtime? | Yes, since 2.2.0-beta.1 (installed: 2.7.2). Does **not** register mod types | `installerHelpers.ts`, Vortex CHANGELOG |
| `IStoreQuery.prefer`? | Replaces the store's priority; lowest wins (GOG 15, Steam 40, EA 50, Ubisoft 55, Epic 60, Xbox 105, registry 100); previously used store always wins | `storeLookup.ts`, `discovery.excerpts.ts`, `store-priorities.txt` |
| Game-art spec? | `gameart.jpg` **2:3, 400×600**, transparent, no name (16:9 still works, cropped) | `raw/vortex-repo/game-art-assets.md` |
| Amazon detection? | Still unsupported (no Amazon store implementation) | `src/renderer/src/util/*` store classes |
| Undocumented instruction types? | Semantics documented in 04 | `InstallManager.excerpts.ts` |
| Unregistered mod type deployed? | **No — silently skipped** (installed, enabled, typed, deploy reports no error, file never deployed) | runtime probe, `raw/probe/probe-report-2026-10-04.json` |

## New findings from the source

- **Unregistered mod types don't deploy — confirmed at runtime** (probe, Vortex 2.7.2): installer `setmodtype` isn't
  validated, deployment only iterates registered types, and no warning is shown. Always `registerModType` every type
  you emit (bundled X Rebirth doesn't — avoid copying).
- Runtime probe also confirmed: both API module names give the same object; installers tested lowest-number first and
  the first `supported: true` ends the search; `init` ran once (renderer only); store priorities as listed;
  `GameStoreHelper` still returns Bluebird.
- `queryArgs` takes precedence over `queryPath`; registry values must be `REG_SZ`.
- Deprecated in 2.8, removed in 2.10: `util.steam`, `util.epicGamesLauncher` → `util.GameStoreHelper.*(…, 'steam'|'epic')`.
- React 18.3.1 types; Bluebird being removed from public APIs (use standard promise methods only).
- `registerHealthCheck` (per-mod diagnostics) and an internal fixture-based test harness (`packages/game-extension-test`).
- Archive paths can use `/` or `\`; match both.

## Remaining conflicts

| Topic | Conflict | Working choice |
|---|---|---|
| Game art in practice | Repo doc says 2:3; all 86 bundled extensions still ship 16:9 | 2:3 `gameart.jpg` as `logo` + 16:9 640×360 Nexus page image |
| Starting version | `0.0.1` in tutorial vs "start at `0.1.0`" in packaging rules | `0.1.0` |
| Nexus category | "Vortex > Extensions" (newest) vs "Vortex > User Extensions" (older) | Use what the upload form offers |
| Vortex version requirements | `context.requireVersion` / "Requires Vortex" main files (legacy) vs "extensions can't declare a version requirement" (2.8 migration guide) | Write one build that works on all 2.x |
| `details.steamAppId` | string (wiki) vs number (README, Dark Souls) | number in `details`; **string** in `environment.SteamAPPId` |
| Review turnaround | 5 working days vs up to 7 days | — |
| Event signatures | wiki API-events page vs vortex-api EVENTS.md | EVENTS.md |

## Still open (need runtime or humans)

1. Reviewer stance on 2:3 vs 16:9 art for new submissions — ask in Discord `#vortex-dev` if it matters.
2. Correct Nexus upload category for game extensions (check the live upload form).
