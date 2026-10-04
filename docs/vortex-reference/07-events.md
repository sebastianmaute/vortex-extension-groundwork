# 07 — Events

Full lists: [wiki: MODDINGWIKI-Developers-Reference-API-events](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-Reference-API-events) (detailed, with examples) and
`raw/vortex-api/EVENTS.md` (newer, more complete index). The two differ in places — signatures below follow EVENTS.md
where they disagree.

## Listening and emitting

```js
context.once(() => {
  context.api.events.on('gamemode-activated', (gameId) => { /* fire-and-forget */ });
  context.api.onAsync('did-deploy', async (profileId, deployment) => { /* Vortex awaits this */ });
});

context.api.events.emit('show-balloon', 'Title', 'Content');          // fire-and-forget command
await context.api.emitAndAwait('deploy-single-mod', gameId, modId);    // async command
```

- Two kinds: **fire-and-forget** (`events.on` / `events.emit`) and **async** (`api.onAsync` / `api.emitAndAwait`).
  Use the matching pair; the event lists say which kind each is.
- "Events" = Vortex tells you; "commands" = you tell Vortex.
- Register listeners inside `context.once`.
- Handlers fire for **all games** — filter by game/profile.

## Most useful for a game extension

| Event | Kind | Args | Typical use |
|---|---|---|---|
| `gamemode-activated` | f&f | `(gameId)` (may be undefined) | React to the user switching to/from your game. |
| `will-deploy` | async | `(profileId, deployment)` | Prep before deploy (merge INIs, write configs). |
| `did-deploy` | async | `(profileId, deployment)` | Post-deploy: write mod list, set primary tool, run game-specific tooling. |
| `will-purge` / `did-purge` | async (EVENTS.md) | `(profileId, lastDeployment?)` / `(profileId)` | Clean up generated files. |
| `did-install-mod` | f&f | `(gameId, archiveId, modId)` | Post-process a mod. |
| `will-remove-mod(s)` / `did-remove-mod(s)` | async | `(gameId, modId(s), options)` | Clean up per-mod artifacts. |
| `mod-enabled` / `mods-enabled` / `mod-disabled` | f&f | `(profileId, modId)` / … | Keep a load order or cache in sync. |
| `profile-will-change` / `profile-did-change` | f&f | `(newProfileId, enqueue)` / `(newProfileId)` | Also fire on game switch (each game has its own profiles). |
| `added-files` | async | `(profileId, [{ filePath, candidates }])` | Files appeared in the mod folder outside Vortex. |

## Verified signatures (Vortex source @ 826298d)

- `deploy-mods`: `(callback: (err) => void, profileId?, progressCB?, deployOptions?: { manual?: true, … })` — the **wiki
  is right, EVENTS.md is wrong** (`(profileId, cb?)`). `{ manual: true }` deploys immediately instead of debounced.
- `start-install`: `(archivePath, callback?: (err, modId) => void)` — installs for the active game; auto-enable follows
  the user's `settings.automation.enable`.
- Enable a mod: `api.store.dispatch(actions.setModEnabled(profileId, modId, true))`.

## Useful commands

`deploy-mods`, `purge-mods`, `purge-mods-in-path(gameId, modType, modPath)` (clean up after changing where an old
version deployed), `start-download-url`, `start-install`, `start-install-download`, `nexus-download`, `show-balloon`,
`show-main-page`, `activate-game`, `quick-launch`, `browse-for-download(url, instructions)`, `trigger-test-run`.

Internal events (don't use): `start-discovery`, `refresh-game-info`, `set-plugin-list`, etc. — see the raw list.
