# 01 — Extension basics

Sources: [wiki: MODDINGWIKI-Developers-General-Introduction-to-Vortex-extensions](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Introduction-to-Vortex-extensions),
[wiki: How-to-package-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/How-to-package-a-game-extension), [wiki: LEGACY-General-Creating-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-General-Creating-a-game-extension),
`raw/vortex-api/README.md`, `raw/vortex-api/MIGRATION.md`, `raw/vortex-api/CHANGELOG.md`.

## Where extensions live

| Location | Purpose |
|---|---|
| `%APPDATA%\Vortex\plugins\<folder>\` | Community / in-development extensions and updates to bundled ones. Folder name is arbitrary; convention `game-<gamename>`. |
| `C:\Program Files\Black Tree Gaming Ltd\Vortex\resources\app.asar.unpacked\bundledPlugins` | Extensions bundled with the installer. **Don't edit** — Vortex warns on start-up if it detects changes. |
| `%APPDATA%\@vortex\main\plugins` | Plugins folder for a **dev build** of Vortex 2.x (was `vortex_devel/plugins` in 1.16). Not needed for a normal install. |

Restart Vortex after adding/changing an extension. Check **Extensions** tab (advanced mode) for load errors.

## Required files

| File | Rules |
|---|---|
| `info.json` | All fields mandatory: `name`, `author`, `version`, `description`. |
| `index.js` | Entry point; default-exports the init function. Bundle all non-Vortex dependencies into it. |
| `gameart.*` | Game tile image (see conflicts below). Reference it from `registerGame({ logo })`. |

All files at the **archive root** — a single nested folder is the #1 review failure. Extra assets may go in subfolders.

### `info.json`

```json
{
  "name": "Game: Bloodstained: Ritual of the Night",
  "author": "Your Name",
  "version": "0.1.0",
  "description": "Support for Bloodstained: Ritual of the Night"
}
```

- `name`: the game name as shown on Nexus Mods. Never change it in later updates; never include the version.
- `version`: semantic versioning, start at `0.1.0`. Must **exactly** match the version entered on Nexus Mods. `< 1.0.0` shows as **Beta** in Vortex.
- If you use a `package.json` build, `extractInfo` (from `vortex-api`) generates `info.json` from `package.json` (`name` must be kebab-case there).

### Game art — settled by `raw/vortex-repo/game-art-assets.md` (Vortex repo, 2026-10)

- **New extensions should author `gameart.jpg` at 2:3 (400×600)**, transparent background, **no game name** in the
  image. Declared via `logo: 'gameart.jpg'`. Existing 16:9 art still works (cover-cropped into the 2:3 box).
- Where the local logo actually appears: Games page only for **non-Nexus games** or offline/startup (Nexus games show
  the Nexus `tile.jpg`, needs `details.nexusPageId`/domain match); Spine sidebar (modern layout, first choice);
  QuickLauncher, Profiles, OS shortcuts (always local).
- The extension browser shows the **manifest image** (from the Nexus mod page), not the local file — the wiki's
  "640×360 png, ≤1 MB, no text" rule is best read as the review requirement for that upload image.
- Reality check: all 86 bundled extensions still ship 16:9 (53× 400×225, 27× 640×360, …); one uses `.webp`, one `.png`.
- **Plan:** ship `gameart.jpg` 400×600 as `logo`, and a 16:9 640×360 image (≤1 MB, no text) as the Nexus page image.
  Older wiki pages (16:9 `gameart.jpg`, 256×144 render) are superseded.

## The init function and `context`

```js
const path = require('path');
const { fs, log, util } = require('vortex-api');

function main(context) {
  context.registerGame({ /* ... */ });
  context.registerInstaller(/* ... */);
  context.once(() => { /* runs after startup, safe to use context.api */ });
  return true;
}

module.exports = { default: main };
```

- Only *register* things in init — no I/O, no side effects. (The wiki says init runs twice because of two processes;
  in Vortex 2.x the runtime probe saw a **single call, renderer process only** — consistent with `onceMain` being
  deprecated. Still keep init side-effect free.)
- Calls on `context` during init are **deferred**: they don't run immediately and don't fail on missing functions.
  If a called function turns out not to exist, **the whole extension is not loaded**. Use `context.optional.registerX(...)`
  for functions provided by extensions that may be absent.
- `context.once(cb)` — runs once after Vortex has fully started, all state loaded and all extensions registered (renderer process).
  Put event listeners and API calls here. No ordering guarantee between extensions' `once` callbacks.
- `context.onceMain` — **deprecated in 2.0** (extensions no longer run on main).
- `context.api` (`IExtensionApi`) — the handle for state, notifications, dialogs, events. Safe to store/pass around after init.
- Nothing you register is implicitly scoped to your game. **Installers are offered every archive for every game** —
  always check `gameId`.
- `context.requireExtension(id, versionRange?, optional?)` — declare dependency on another extension (e.g. `'modtype-bepinex'`).
- `context.requireVersion(semverRange)` — exists in the types, **but** the 2.8 migration guide states "Extensions can't
  declare a Vortex version requirement and Vortex updates them automatically, so one build has to work for every user."
  Treat it as unreliable; write code that works on all current 2.x versions.

## `vortex-api` naming (2.x change)

- The GitHub repo `Nexus-Mods/vortex-api` is **archived**. From Vortex 2.2 types ship as npm **`@nexusmods/vortex-api`**.
- Bundled extensions in the Vortex monorepo now `require("@nexusmods/vortex-api")` (see `raw/examples/game-darksouls.index.js`).
- ✅ **Both names work at runtime.** `src/renderer/src/util/extensionRequire.ts` intercepts `require` and returns the
  same API proxy for `"vortex-api"` and `"@nexusmods/vortex-api"` (`raw/vortex-repo/src-excerpts/extensionRequire.ts`).
  14 of the 15 community extensions installed here use the unscoped name. Prefer `@nexusmods/vortex-api` for new code
  (matches the npm types package).
- The proxy prefixes `log()` messages with your extension's namespace and reports use of **deprecated** API members.
- Also intercepted: `react-select`, `redux-act` (actions get tagged with your extension name). Other modules resolve
  from Vortex's bundle first, then normal Node resolution.
- `vortex-api` vs `context.api`: the former is a library of helpers/types (`fs`, `util`, `log`, `selectors`, `actions`, `types`);
  the latter is the stateful handle into the running app.

## Promises

Vortex is removing Bluebird from its public API (`raw/vortex-api/bluebird.md`): return values become `Promise<T>`,
parameters accept `PromiseLike<T>`. Use `async/await` and only standard methods (`then`/`catch`/`finally`) — Bluebird
extras like `.tap()`, `.map()`, `.reflect()`, `.return()` on Vortex results will break as APIs migrate
(`GameStoreHelper` still returns Bluebird today). Always handle rejections — an unhandled one shows an error and can
crash Vortex. The legacy `toBlue()` wrapper is unnecessary for new code (the bundled X Rebirth registers plain
async/native-promise installers).

## Deprecations to avoid (Vortex 2.8+, from `raw/vortex-api/CHANGELOG.md` / `MIGRATION.md`)

| Deprecated | Use instead | Removed |
|---|---|---|
| `util.steam.findByAppId(id)` / `.findByName(n)` | `util.GameStoreHelper.findByAppId(id, 'steam')` / `findByName(n, 'steam')` | 2.10 (throws `TypeError`) |
| `util.epicGamesLauncher.*` | `util.GameStoreHelper.*(…, 'epic')`; `isGameInstalled` → `findByAppId(id,'epic').then(()=>true,()=>false)` | 2.10 |
| `context.onceMain` | `context.once` | — |
| `React.StatelessComponent` / `SFC` | `React.FC` (Vortex now on React 18.3.1, legacy render mode) | — |

Don't feature-detect `GameStoreHelper` — it has accepted a store id since 2019. Prefer `findByAppId` over `findByName`.
