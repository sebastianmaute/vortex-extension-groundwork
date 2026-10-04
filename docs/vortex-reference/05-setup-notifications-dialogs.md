# 05 — Setup step, notifications, dialogs

Sources: [wiki: MODDINGWIKI-Developers-General-Creating-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/MODDINGWIKI-Developers-General-Creating-a-game-extension), [wiki: How-to-test-a-game-extension](https://github.com/Nexus-Mods/Vortex/wiki/How-to-test-a-game-extension),
[wiki: LEGACY-Tutorial-Common-patterns-Vortex-API-usage](https://github.com/Nexus-Mods/Vortex/wiki/LEGACY-Tutorial-Common-patterns-Vortex-API-usage), `raw/examples/game-darksouls.index.js`.

## `setup(discovery)`

Runs every time the game mode activates (Vortex starts with it active, or the user switches to it). If it rejects,
the user can't manage the game. To use the API: `setup: (discovery) => prepareForModding(context.api, discovery)`.

**Vortex does not create folders for you.** Create `queryModPath` and every mod-type path here (a top review failure).
Prefer `fs.ensureDirWritableAsync` (creates + ensures writable; Vortex may help fix permissions) over `ensureDirAsync`.

```ts
async function setup(api, discovery) {
  try {
    await fs.ensureDirWritableAsync(path.join(discovery.path, 'mods'));
  } catch (error) {
    api.showErrorNotification('Failed to setup extension', error);
    throw error;
  }
}
```

`discovery` (`IDiscoveryResult`): `path`, `store`, `pathSetManually`, `tools`, `environment`, `executable`, …

## Dependency / tool warnings

If most mods need a loader (script extender, BepInEx, UE4SS…), tell the user. A notification is enough to pass review:

```js
api.sendNotification({
  id: 'mygame-loader-missing',
  type: 'warning',                 // 'activity' | 'global' | 'success' | 'info' | 'warning' | 'error' | 'silent'
  title: 'Loader not installed',
  message: 'Most mods for this game need Loader.',
  allowSuppress: true,             // user can hide it permanently
  actions: [{ title: 'Download', action: () => util.opn(LOADER_URL).catch(() => undefined) }],
});
```

Check presence first: `fs.statAsync(path.join(discovery.path, 'Loader.dll')).catch(() => api.sendNotification(...))`.
Other helpers: `api.showErrorNotification(title, err)`, `util.opn(url)`.

## Dialogs: `api.showDialog(type, title, content, actions, id?)`

- `type`: `'success' | 'info' | 'error' | 'question'`. Returns a promise of `{ action: <label>, input: {...} }`.
- Must not be called during init — use `context.once` or `setup`.
- `actions`: `[{ label, default?: true }]` (`default` = Enter key).
- Reject with `new util.UserCanceled()` to abort (in `setup` this stops the game activating; resolve instead to allow
  managing without the dependency).

| `content` key | Meaning |
|---|---|
| `text` | Plain wrapped text (not selectable). |
| `message` | Scrollable, selectable text box (`options.wrap`). |
| `bbcode` | BBCode-formatted text. |
| `checkboxes` | Multi-select. |
| `choices` | Radio buttons (single select). |
| `input` | `[{ id, type: 'text' | 'password', label }]`; read via `result.input[id]`. |
| `options` | `{ wrap, translated, order: ['checkboxes', 'text'] }`. |
| `condition` | `(content) => [{ actions: ['Continue'], errorText, id }]` — disable buttons until input is valid. |

Alternative used by bundled extensions: `api.store.dispatch(actions.showDialog(type, title, content, [{ label, action: () => ... }]))`
where each action has its own callback (see Dark Souls `setup`).
