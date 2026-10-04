# Vortex Extension Groundwork

Research and tooling for building a [Vortex](https://www.nexusmods.com/about/vortex/) (Nexus Mods) game extension,
assembled before writing the extension itself. Game-agnostic: reusable for any game.

It was used to build the [Nivalis Nights Vortex extension](https://github.com/sebastianmaute/vortex-nivalisnights)
([Nexus Mods](https://www.nexusmods.com/site/mods/2413)).

## What's here

| Path | Contents |
|---|---|
| [`docs/vortex-reference/`](docs/vortex-reference/README.md) | **Start here.** Local reference: index, starter `index.js`, resolved questions, source conflicts, and topic guides 01–09 (basics, `registerGame`, detection, installers & mod types, setup/dialogs, load order, events, advanced, build/test/publish). |
| `docs/vortex-reference/raw/` | Verbatim GPL-3.0 sources: vortex-api docs and type excerpts, Vortex source excerpts, example extensions, plus the runtime probe report. The Vortex wiki is **linked, not copied** ([live wiki](https://github.com/Nexus-Mods/Vortex/wiki), snapshot commit `c68de02`). |
| [`probe/`](probe/README.md) | **Vortex Probe** — a throwaway diagnostics extension that verifies facts against an installed Vortex, including a sandboxed fake game for install/deploy tests. |

## How the references were built (2026-10-04)

1. Crawled the Nexus-Mods/Vortex GitHub wiki (commit `c68de02`) starting from *Creating a game extension*.
2. Followed its links to the `vortex-api` type definitions — discovered the wiki predates Vortex 2.x.
3. Closed the remaining gaps by reading the Vortex source (`Nexus-Mods/Vortex` @ `826298d`).
4. Confirmed the key behaviours at runtime with the probe on Vortex **2.7.2** (Electron 43).

Facts marked ✅ in the topic guides are verified against source and/or runtime; conflicts between sources are listed in
the reference README.

## Key findings

- Both `require('vortex-api')` and `require('@nexusmods/vortex-api')` resolve to the same API object.
- `registerGame({ queryArgs })` discovers games across stores without code and takes precedence over `queryPath`.
- Installers run **lowest priority number first**; the first `supported: true` wins (FOMOD 10/20, fallback 1000).
- `util.declareInstallers` (2.2+) builds installers from a table — but does **not** register mod types.
- A mod tagged with an **unregistered mod type is silently never deployed** — always `registerModType` it.
- `util.steam` / `util.epicGamesLauncher` are deprecated (2.8), removed in 2.10 → use `util.GameStoreHelper`.
- New game art: `gameart.jpg` at 2:3 (400×600), transparent, no game name.

## Using the probe

See [`probe/README.md`](probe/README.md). Note: `probe/vortex-probe/index.js` hard-codes
`PROBE_ROOT = C:\Claude\nivalis-nights\probe` — adjust it if you clone elsewhere.

## License

Original content: [EUPL-1.2](LICENSE) © 2026 Sebastian Maute. The verbatim Vortex excerpts under
`docs/vortex-reference/raw/` stay under GPL-3.0, and the Vortex wiki is linked rather than copied — see
[NOTICE.md](NOTICE.md).
