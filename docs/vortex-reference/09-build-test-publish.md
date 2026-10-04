# 09 — Project setup, testing, packaging, publishing

Sources: [wiki: LEGACY-General-Project-management](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-General-Project-management), [wiki: LEGACY-General-Setting-up-your-dev-environment](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-General-Setting-up-your-dev-environment),
`raw/vortex-api/MIGRATION.md`, [wiki: How-to-test-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/How-to-test-a-game-extension), [wiki: How-to-package-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/How-to-package-a-game-extension),
[wiki: MODDINGWIKI-Developers-General-Packaging-an-extension](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Packaging-an-extension), [wiki: LEGACY-General-Packaging-extensions](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-General-Packaging-extensions),
[wiki: How-to-submit-a-game-extension-for-review](https://github.com/Nexus-Mods/Vortex/wiki/How-to-submit-a-game-extension-for-review), [wiki: How-to-upload-an-extension-to-nexus](https://github.com/Nexus-Mods/Vortex/wiki/How-to-upload-an-extension-to-nexus).

## Option A — plain JS (no build)

Write `index.js` + `info.json` + art directly in `%APPDATA%\Vortex\plugins\game-<name>\`. Only Node built-ins and
modules Vortex ships can be `require`d. Fine for simple extensions.

## Option B — TypeScript/bundled project

- Scaffold: `npm init vortex-extension`, or clone `https://github.com/nexus-mods/sample-extension`.
- Legacy sample scripts: `yarn lint`, `yarn build`, `yarn copyplugin` (copies to `%appdata%/vortex/plugins`), `yarn bundle7z`.
- `extractInfo` (bin from vortex-api) generates `info.json` from `package.json`; ship the contents of `dist/`.
- Bundle your own dependencies; mark Vortex-provided modules **external** so they aren't loaded twice.

### Vortex 2.x tooling (supersedes the wiki's webpack 4 / Yarn 1 / Electron 8 setup)

- Types: `"@nexusmods/vortex-api": "^2.2.0"` (or alias `"vortex-api": "npm:@nexusmods/vortex-api@^2.2.0"`).
- Runtime packages (React, Redux, Bluebird, …) are `peerDependencies` of vortex-api — auto-installed by pnpm, npm 7+,
  Yarn Berry. Yarn Classic needs them listed manually. Git-hosted packages (e.g. `winapi-bindings`, `turbowalk`,
  `node-7z`) must be added by hand at the commit hashes in Vortex's `pnpm-workspace.yaml` (list in MIGRATION.md).
- Bundler: webpack still works (`vortex-api/bin/webpack` helper handles externals) or **Rolldown** (what Vortex uses):

```js
// rolldown.config.mjs (from MIGRATION.md)
import { defineConfig } from "rolldown";
import { builtinModules, createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { peerDependencies } = require("vortex-api/package.json");
const external = [...new Set([...builtinModules.filter(m => !m.startsWith("_")),
  ...Object.keys(peerDependencies || {}), "electron", "vortex-api"])];
export default defineConfig({
  input: "src/index.ts",
  output: { file: "dist/index.js", format: "cjs", sourcemap: true, exports: "auto" },
  external, platform: "node",
  resolve: { extensions: [".js", ".jsx", ".json", ".ts", ".tsx"], tsconfigFilename: "tsconfig.json" },
});
```
- `VORTEX_VERSION` is gone — use `context.api.getState().app.appVersion`.
- React 18.3.1 types (2.8): declare `children?: React.ReactNode` explicitly, `React.FC` instead of `SFC`; if npm fails
  with ERESOLVE use `--legacy-peer-deps` (react-select@1.3.0 peer cap). Runtime is unaffected.
- Bundled extensions build `src/index.ts` → `dist/index.cjs` with Rolldown via the repo's `scripts/extensions-rolldown.mjs`
  (`raw/examples/game-xrebirth/build.mjs`); for a user extension, ship `index.js` as the docs require.
- Native modules must target Vortex's Electron version (the wiki's `.npmrc` with Electron 8.2 is outdated).

## Testing (what reviewers expect)

- **80/20 rule:** install the most popular mods for the game on Nexus (excluding ReShade presets / exe installers) and
  make sure they work.
- Test on a **clean game install**, ideally from multiple stores, and on **another person's PC**
  (send the zip; they extract to `%APPDATA%\Vortex\Plugins\<folder>`; no upload needed).
- Reviewers also install a **collection** and run the game with mods.

### Automated testing (Vortex repo, new — not in the wiki)

- `packages/game-extension-test` (`@vortex/game-extension-test`, private): downloads real mods from Nexus for a game
  and runs them through the extension's installers. CLI: `pnpm start -- --game <id>` (or `--games a,b` / `--all`),
  needs `NEXUS_API_KEY`. Only runs against extensions inside a Vortex monorepo checkout (`extensions/games/`), so
  using it means copying our extension there.
- Each game provides a `test-descriptor.ts` (see `raw/examples/game-xrebirth/src/test-descriptor.ts`): fixture counts
  (`mostPopular`, `mostRecent`, `oldest`, `all`), synthetic content, and `skipHeuristics` for archives that aren't mods.
- Unit tests: X Rebirth ships vitest tests for its installers and health checks (`installers.test.ts`, `diagnostic.test.ts`);
  `packages/extension-test-mocks` provides API mocks.
- `context.registerHealthCheck({ id, gameId, name, description, category, severity, triggers, checkMod })` (added with
  `declareInstallers` in 2.2) adds per-mod diagnostics, e.g. "installer produced no files" (see `diagnostic.ts`).

### Common review failures

1. Packaging: files inside a single nested folder; non-semver version; wrong game art (size, text).
2. Absolute paths (`c:\games\…`) — everything must be relative to the discovered game path.
3. Not creating needed folders (`queryModPath`, mod-type paths) in `setup`.
4. Not telling users about required dependencies (script extenders, loaders).

## Packaging

```
game-mygame-0.1.0.zip
├── info.json      *
├── index.js       *
├── gameart.jpg    *   (2:3, 400×600 — see 01)
└── assets/        (optional subfolders)
```
- Version in `info.json` == version on Nexus, semver, bump on every re-upload.
- Exactly **one** file under Main Files. The legacy wiki allows an exception (several main files with mutually exclusive
  `Requires Vortex <range>` in the description), **but** the 2.8 migration guide says extensions can't declare a Vortex
  version requirement and are auto-updated, so one build must work for every user. Don't rely on version splitting.
- Keep an accurate changelog on the mod page (checked in review).

## Publishing

1. Upload at nexusmods.com/site (Modding Tools → Upload). Category — **sources conflict**: newest page says
   "Vortex > Extensions"; older pages say "Vortex > User Extensions". Pick whatever the upload form currently offers for game extensions.
2. Submit the GitHub **Review Extension** form:
   https://github.com/Nexus-Mods/Vortex/issues/new?assignees=&labels=extension+%3Agear%3A&projects=&template=review-extension.yaml&title=Review%3A+Game+Name
3. The extension is under moderation during review. Response "within 5 working days" (newest) / "up to 7 days" (older).
   Pass → added to the manifest (visible in Vortex's Extensions dialog). Fail → iterate in the issue comments.
4. Help: Discord `#vortex-dev`.

The old route of a PR to `Nexus-Mods/vortex-games` is obsolete — that repo is archived.
