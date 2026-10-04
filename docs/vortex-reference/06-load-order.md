# 06 — Load order (File-Based Load Order API, "FBLO")

Sources: [wiki: LEGACY-Tutorial-File-Based-Load-Order-API](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-File-Based-Load-Order-API) (Kenshi), [wiki: LEGACY-Tutorial-FBLO-API-Non-file-based-games](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-FBLO-API-Non-file-based-games)
(Destroy All Humans!, UE4 prefixes), [wiki: MODDINGWIKI-Developers-General-Adding-a-load-order-page](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Adding-a-load-order-page) (Hogwarts Legacy),
`raw/vortex-api/api-excerpts.d.ts` (`ILoadOrderGameInfo`), `raw/vortex-api/MIGRATION.md`.

Only needed if the game's mod load order matters. Gamebryo/Bethesda games use LOOT instead (see the user-side page
[wiki: MODDINGWIKI-Users-General-The-Vortex-Approach-to-Load-Order](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Users-General-The-Vortex-Approach-to-Load-Order)).

## Registration

```js
context.registerLoadOrder({
  gameId: GAME_ID,
  validate: (prev, current) => validate(context.api, prev, current),
  deserializeLoadOrder: () => deserialize(context.api),
  serializeLoadOrder: (loadOrder, prev) => serialize(context.api, loadOrder, prev),
  toggleableEntries: false,      // checkboxes per entry (type default: true)
  usageInstructions: 'Drag and drop… the mod further down loads last and wins conflicts.',  // string (BBCode) or React component
  // clearStateOnPurge: true (default) | false to keep the order across purge
  // customItemRenderer: React component for entries
  // noCollectionGeneration: true to opt out of auto collection data
});
```

## Entry shape (`ILoadOrderEntry`)

`{ id, enabled, name, modId?, locked?, data? }`
- `id`: unique per entry (shown if `name` is empty). One mod can contribute several entries.
- `modId`: Vortex mod id (`state.persistent.mods[gameId]`). **Absent → shown as external** (manually/other-tool installed).
- `locked`: `true | false | 'always' | 'never'` — only shows a lock icon; **you** must enforce the position.
- `data`: arbitrary payload (e.g. `{ prefix: 'AAB' }`).

## The three functions

| Function | Contract | Called when |
|---|---|---|
| `validate(prev, current)` | Resolve `undefined` if valid, else `{ invalid: [{ id, reason }] }`. Shown in the page + error notification. | Before every serialize; right after every deserialize. Invalid after deserialize → order reverted and locked until fixed. |
| `deserializeLoadOrder()` | Read your file (and scan the mods folder), return entries in current order. **Don't sort here** — it desyncs page vs file. Filter out disabled/removed mods, append new ones at the bottom. | Page mounts; after a tool/the game exits; profile change; deploy/purge. |
| `serializeLoadOrder(lo, prev)` | Write `lo` (already in final order) to disk. **Don't sort here either.** | After validation passes, on every change (drag-drop etc.). |

Write the file wherever suits: the game's own mod list (e.g. Kenshi `data/mods.cfg`) or your own JSON, e.g.
`%APPDATA%\Vortex\<gameId>\<profileId>_loadOrder.json`. After writing, prompt a deploy (the Hogwarts example dispatches
`setDeploymentNecessary`); you can't auto-deploy because you don't know when the user has finished dragging.

Tip from the docs: write `validate` first, then make (de)serialize obey it.

## Games that load mods alphabetically (UE4/UE5 `~mods`)

Control order by renaming each mod's deploy folder with a prefix:
- Store a prefix per entry in `data` during **serialize** (index → `AAA`, `AAB`, …).
- Set `mergeMods: (mod) => prefixFor(mod) + '-' + mod.id` in `registerGame` (fallback `'ZZZZ-' + mod.id`), reading
  `state.persistent.loadOrder[profileId]`. Set `requiresCleanup: true`.
- Make deserialize the "point of truth" (drop disabled mods, append new ones) so Vortex triggers serialize.

## Extras

- Sort button: `context.registerAction('fb-load-order-icons', 200, 'loot-sort', {}, 'Sort and Save', handler, () => activeGameId === GAME_ID)`.
  In the handler: deserialize → sort → validate → serialize, with error notifications.
- **Vortex 2.0:** custom load-order main pages should use `priority: 30` and sentence-case names ("Load order").
- `registerLoadOrderPage(IGameLoadOrderEntry)` also exists; every current doc/example uses `registerLoadOrder`, so it
  appears to be the older API (not documented anywhere we have).
- Deploy prompt: `api.store.dispatch(actions.setDeploymentNecessary(gameId, true))`.
