# Vortex Probe

Throwaway diagnostics extension that verifies facts in `docs/vortex-reference/` against the installed Vortex (2.7.2).

| Path | What |
|---|---|
| `vortex-probe/` | Extension source (copied to `%APPDATA%\Vortex\plugins\vortex-probe`) |
| `fake-game/` | Sandbox "game" folder for the fake game `vortexprobe` (only `probe-game.exe`, a text file) |
| `test-mods/` | `probe-default.zip`, `probe-registered.zip`, `probe-unregistered.zip`, `probe-order.zip` |
| `results/probe-report.json` | Written by the probe |

## Part A — automatic (just start Vortex)

On startup it records: whether `require('vortex-api')` and `require('@nexusmods/vortex-api')` return the same object,
which `util` helpers exist (`declareInstallers`, …), Vortex/Electron versions, `api.ext` members, store ids + priorities,
whether `GameStoreHelper` returns Bluebird, and how often `init` runs.

## Part B — mod-type / installer-order test (manual, sandboxed)

1. Games page → find **Vortex Probe (dev test)** (should be auto-discovered; else set path to `probe\fake-game`) → **Manage**.
2. Mods page → toolbar button **Run probe test** (also in the top-right menu).
3. It installs the 4 archives, enables them, deploys, and writes the result into `installTest` in the report.

Questions it answers:
- Does a mod whose installer emits `setmodtype` with an **unregistered** type get deployed? (`unregistered.txt deployed anywhere`)
- Does a registered type deploy to its own path? (`registered.txt in registered/`)
- Installer order: two installers accept `probe-order.zip`, registered 40 then 30 — the winner file name shows which ran.

Re-running: remove the four probe mods first (Mods page → select → Remove), otherwise Vortex asks to replace them.

## Removal

1. Vortex: Games page → Vortex Probe → Stop managing (removes its staging folder/profile).
2. Delete `%APPDATA%\Vortex\plugins\vortex-probe`.
3. Optionally delete this `probe/` folder.
