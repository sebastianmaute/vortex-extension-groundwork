# 04 — Installers, mod types, stop patterns, overrides, FOMOD

Sources: [wiki: MODDINGWIKI-Developers-General-Creating-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Creating-a-game-extension), [wiki: LEGACY-General-Creating-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-General-Creating-a-game-extension)
(stop patterns), [wiki: File-Based-Override-Instructions](https://github.com/Nexus-Mods/Vortex/wiki/File-Based-Override-Instructions), [wiki: LEGACY-Tutorial-Common-patterns-Vortex-API-usage](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-Common-patterns-Vortex-API-usage) (7-Zip),
[wiki: MODDINGWIKI-Users-General-How-to-create-mod-installers](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Users-General-How-to-create-mod-installers), [wiki: MODDINGWIKI-Developers-Troubleshooting-Repairing-an-invalid-FOMOD-installer](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-Troubleshooting-Repairing-an-invalid-FOMOD-installer),
`raw/vortex-api/api-excerpts.d.ts`, `raw/vortex-api/README.md`.

## How a mod gets installed

1. Vortex extracts the archive and offers the file list to registered installers, ordered by priority.
2. The first installer whose `testSupported` resolves `supported: true` produces `instructions`.
3. Instructions stage files into the mod's staging folder; mod types (via `test` over the instructions) decide
   **where** the mod deploys. Default target = `queryModPath`.
4. With no custom installer, Vortex unpacks the archive as-is (optionally trimmed by **stop patterns**).

Two ways to customise packaging: **stop patterns** (regex, no code) or a **custom installer** (JS, full control).

## Stop patterns

```js
details: {
  stopPatterns: [
    '(^|/)textures(/|$)',      // the dir containing "textures"…
    '(^|/).*\\.es(p|m|l)$',     // …or an .esp/.esm/.esl file maps to the mod root
  ],
}
```
Archive `Readme.txt, mymod/textures/foobar.dds, mymod/foobar.esp` → installs `foobar.esp` + `textures/foobar.dds` at mod root.
Compiled case-insensitively (`compileStopPatterns`). Usable as a match kind in `declareInstallers`.

## `registerInstaller`

```ts
registerInstaller(id: string, priority: number, testSupported: TestSupported, install: InstallFunc): void
type TestSupported = (files: string[], gameId: string, archivePath?: string, details?: ITestSupportedDetails)
                       => PromiseLike<{ supported: boolean; requiredFiles: string[] }>
type InstallFunc  = (files: string[], destinationPath: string, gameId: string, progressDelegate,
                     choices?, unattended?: boolean, archivePath?: string, options?: IInstallationDetails)
                       => PromiseLike<{ instructions: IInstruction[] }>
```

- `id`: unique. Tutorial priority `25`; README example uses `50`.
- ✅ **Priority: lower number is tried first** (`InstallManager.addInstaller` sorts ascending: "at priority 0 the
  extension would always be the first to be queried"). Core priorities: FOMOD native **10**, FOMOD IPC **20**,
  dazip **15**, enb/gedosato **50**, **fallback 1000** (unpack as-is). So a game installer at 25 runs *after* FOMOD
  detection; to pre-empt FOMOD you'd need < 10. ✅ Runtime probe: the first installer returning `supported: true`
  ends the search — higher-numbered installers are never even tested. Evidence: `raw/vortex-repo/src-excerpts/InstallManager.excerpts.ts`,
  `core-installer-priorities.txt`.
- Several installers for one game: give the most specific match the lowest number (X Rebirth uses 50…90, see example).
- `files`: relative paths inside the archive; directories end with `path.sep`.
- **Always check `gameId === GAME_ID` in `testSupported`** — installers see every game's archives.
- `requiredFiles`: files that must be extracted before `install` runs (usually `[]`).
- `destinationPath`: the extraction/staging dir (usable for reading files or repacking).

### Instructions (`IInstruction`)

`{ type, path?, source?, destination?, section?, key?, value?, submoduleType?, data?, rule? }`

Semantics verified in `InstallManager` (processing order: mkdir → copy/extract → generatefile → iniedit → submodule →
attribute → enableallplugins → setmodtype → rule):

| `type` | What Vortex does |
|---|---|
| `copy` | Extract `source` (archive-relative) to `destination` (relative to the mod's staging/deploy root). |
| `mkdir` | `ensureDir(destination)` in staging. |
| `generatefile` | Write `data` (string/Buffer) to `destination`, creating parent dirs. |
| `iniedit` | Groups by `destination` + `section`, writes `key = value` lines into `Ini Tweaks/From Installer [<basename>].ini` in the mod and enables that INI tweak. Does **not** edit the game's INI directly. |
| `submodule` | Installs the nested archive at `path` as part of this mod (its own installer pass). |
| `attribute` | `setModAttribute(key, value)` — e.g. `customFileName`, `description`, `author`, `version` (X Rebirth). |
| `setmodtype` | Sets the mod's type (`value`). If several, **last wins** (logged as error). **Not validated** — see mod types below. |
| `rule` | `addModRule(rule)` (dependency/order rules, `IRule`). |
| `error` | Shows "Installer reported errors" (`source` = message). If any has `value: 'fatal'` the install is aborted. |
| `unsupported` | Offers an error report "installer uses unimplemented functions". |

All `destination`s are path-validated; invalid ones abort with "Invalid installer instructions". Archive entries can
arrive with `/` **or** `\` separators — match both (X Rebirth's `isUnderBase` does).

### Wiki example: put the `.pak` at the mod root

```js
const MOD_FILE_EXT = '.pak';

function testSupportedContent(files, gameId) {
  const supported = (gameId === GAME_ID) &&
    files.some(f => path.extname(f).toLowerCase() === MOD_FILE_EXT);
  return Promise.resolve({ supported, requiredFiles: [] });
}

function installContent(files) {
  const modFile = files.find(f => path.extname(f).toLowerCase() === MOD_FILE_EXT);
  const idx = modFile.indexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const filtered = files.filter(f => f.indexOf(rootPath) !== -1 && !f.endsWith(path.sep));
  const instructions = filtered.map(f => ({ type: 'copy', source: f, destination: f.substr(idx) }));
  return Promise.resolve({ instructions });
}

context.registerInstaller('bloodstainedrotn-mod', 25, testSupportedContent, installContent);
```

> ⚠️ Our observation: when the `.pak` sits at the archive root, `rootPath === '.'` and `f.indexOf('.')` matches
> nearly every file — the filter stops filtering. Use a proper prefix check that accepts both separators (see the starter in README.md, or `isUnderBase` in `raw/examples/game-xrebirth/src/installers.ts`).

## `declareInstallers` (new in vortex-api 2.x — not in the wiki)

Data-driven alternative: one call registers a test/install pair per spec.

Exported from the `util` namespace (`util.declareInstallers`, `util.makeInstallerFromSpec`, `util.compileStopPatterns`).

```ts
util.declareInstallers(context, GAME_ID, [
  { id: 'pak', priority: 25, modType: undefined,
    match: { kind: 'extensions', list: ['.pak'], mode: 'any' },
    install: { stripCommonRoot: true } },
]);
```

- `match.kind`: `'extensions' | 'regex' | 'filename'` (each with `mode: 'any' | 'all'`), `'stopPatterns'`
  (uses `details.stopPatterns`), `'custom'` (`predicate(files)`). Directory entries are filtered out first.
- Install always emits `copy` for every non-directory file; `stripCommonRoot` removes a single wrapping top-level folder.
- Registration id = `${gameId}-${spec.id}` when `modType` is unset; if `modType` is set it's emitted as `setmodtype`.
- `makeInstallerFromSpec(spec, gameId)` returns `{ testSupported, install }` to mix with hand-written installers.
- ✅ Available since **Vortex 2.2.0-beta.1** (CHANGELOG, PR #23074); exported from `util` at runtime (`src/renderer/src/util/api.ts`).
  Installed Vortex here is 2.7.2.
- Implementation facts (`raw/vortex-repo/src-excerpts/installerHelpers.ts`):
  - Test checks `gameId` for you; `requiredFiles` = first matching file.
  - Matching is case-insensitive for `extensions`/`filename`; `regex` uses your flags.
  - `custom` predicates get the **raw** list (directory entries included); other kinds see files only.
  - `stripCommonRoot` strips only when **every** file shares one top-level dir (either separator).
  - Registration id = `spec.modType` if set, else `${gameId}-${spec.id}`.
- Reference implementation: `raw/examples/game-xrebirth/src/installers.ts` (6 specs + 1 hand-written XML installer).
- ⚠️ **`declareInstallers` does not register mod types.** A spec's `modType` only emits `setmodtype`. Register each
  id yourself with `registerModType`, otherwise see the warning below.

## Mod types (`registerModType`)

Use when a game has **several deploy targets** (e.g. `Mods/`, `Binaries/`, game root).

```ts
registerModType(id, priority, isSupported: (gameId) => boolean, getPath: (game: IGame) => string,
                test: (instructions: IInstruction[]) => Promise<boolean>, options?: IModTypeOptions)
```

- `priority`: when two types both match, **smaller number wins**; use `100` unless you need otherwise.
- How a type is chosen: if the installer emitted `setmodtype`, that value is used (last one wins). Otherwise
  `determineModType` runs each registered type's `test` in ascending priority; first match wins; none → `""` (default
  type → `queryModPath`).
- ⚠️ **Installer `setmodtype` values are not checked against registered types** (only the mod-author override file
  is). Deployment iterates only types that have a path (`deployableModTypes` filters `getModPaths`, then
  `mod.type === typeId`), so a mod tagged with an **unregistered** type is silently **never deployed** — ✅ confirmed by
  the runtime probe (installed + enabled + typed, deploy returned no error, file absent).
  Always pair every `setmodtype` / spec `modType` with a `registerModType`. (Bundled `game-xrebirth` tags 6 types and
  registers none — probably a bug there; don't copy that part.)
- `getPath`: **absolute** target path (usually `path.join(discoveryPath, 'Sub', 'Dir')`).
- `test`: inspect the installer's instructions; return true if the mod is this type. Or have the installer emit
  `{ type: 'setmodtype', value: '<id>' }` directly.
- `options`: `{ name, mergeMods (bool | (mod) => string), customDependencyManagement, deploymentEssential, noConflicts }`.
- Users can change a mod's type in the mod details panel.
- Built-in **`dinput`** ("Engine Injector") deploys to the game root and is available to all games.
- Create every mod-type target folder in `setup` — Vortex doesn't create them.
- Review the **full** list of a game's types by reading its `registerModType` calls.

```js
context.registerModType('mygame-binaries', 25, (gameId) => gameId === GAME_ID,
  () => path.join(getDiscoveryPath(context.api), 'Binaries', 'Win64'),
  (instructions) => Promise.resolve(instructions.some(i => i.type === 'copy' && path.extname(i.destination) === '.dll')),
  { name: 'Binaries', mergeMods: true });
```

## Mod-author override file (Vortex 1.14+)

`vortex_override_instructions.json` at the mod root = `IInstruction[]` that replaces the extension's decision. Meant as
a stopgap for buggy extensions. Ignored: `generatefile`, `unsupported`, `error` (abuse risk). **Not applied when
installing through a collection.** Mod type must be supported by the active game.

```json
[{ "type": "setmodtype", "value": "dinput" },
 { "type": "copy", "source": "someDirectory/someFile.txt", "destination": "someNewDirectory/someFileRenamed.txt" }]
```

## Games that load zipped mods (repack pattern)

For games that need `.zip`/`.7z` in the mod folder (DOOM, Farming Simulator): pass through already-zipped files,
otherwise repack loose files with `new util.SevenZip()`:

```js
const szip = new util.SevenZip();
const archiveName = path.basename(destinationPath, '.installing') + '.zip';
const archivePath = path.join(destinationPath, archiveName);
const entries = await fs.readdirAsync(destinationPath);
await szip.add(archivePath, entries.map(e => path.join(destinationPath, e)), { raw: ['-r'] });
return { instructions: [{ type: 'copy', source: archiveName, destination: path.basename(archivePath) }] };
```
7-Zip wrapper docs: https://github.com/Nexus-Mods/node-7z

## FOMOD (author-side installers)

- Vortex runs FOMOD (`fomod/info.xml` + `fomod/ModuleConfig.xml`, schema **ModConfig 5.0**) natively. Output goes to the
  game's mod folder (`queryModPath`) — the FOMOD Creation Tool calls it `DATA\` but Vortex maps it.
- Suits games with one designated mod folder.
- Group types seen: `SelectAll` (intro / preselected), `SelectExactlyOne` (variants).
- Vortex is a **strict** consumer (full schema support); MO2/NMM-CE/Kortex "best guess" invalid XML. Validate with VS Code's
  XML extension. Common fix: `<pattern>` needs `<dependencies />` before `<type>` — **element order matters**.
- Schema docs: https://fomod-docs.readthedocs.io/_/downloads/en/latest/pdf/
- `ITestSupportedDetails.hasXmlConfigXML` / `hasCSScripts` tell your test function whether a FOMOD is present
  (useful to defer to the FOMOD installer).
