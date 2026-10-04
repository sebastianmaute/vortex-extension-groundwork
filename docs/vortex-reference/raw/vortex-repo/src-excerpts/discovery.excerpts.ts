// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/gamemode_management/util/discovery.ts#L125-L153 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 125-153

async function queryByArgs(
  discoveredGames: { [id: string]: IDiscoveryResult },
  game: IGame,
): Promise<IGameStoreEntry | undefined> {
  // TODO: Bluebird to native
  const results = await Promise.resolve(storeLookup.find(getGameStoresSafe(), game.queryArgs));
  const filtered = (
    await Promise.all(
      results.map<Promise<IGameStoreEntry | undefined>>((res) =>
        stat(res.gamePath)
          .then(() => res)
          .catch(() => undefined),
      ),
    )
  ).filter(Boolean);

  if (filtered.length === 0) return undefined;

  const discoveredStore = discoveredGames[game.id]?.store;
  const prio = (entry: IGameStoreEntry) => {
    if (discoveredStore !== undefined && entry.gameStoreId === discoveredStore) {
      return 0;
    } else {
      return entry.priority ?? 100;
    }
  };

  return filtered.sort((lhs, rhs) => prio(lhs) - prio(rhs))[0];

// Source: https://github.com/Nexus-Mods/Vortex/blob/826298d/src/renderer/src/extensions/gamemode_management/util/discovery.ts#L278-L305 (commit 826298d, 2026-10-03; fetched 2026-10-04) | verbatim excerpt, lines 278-305
      return undefined;
    }

    log("debug", "discovering game", game.id);

    try {
      if (game.queryArgs) {
        const result = await queryByArgs(discoveredGames, game);
        if (!result) return undefined;

        return await handleDiscoveredGame(
          game,
          result.gamePath,
          result.gameStoreId,
          discoveredGames,
          onDiscoveredGame,
          onDiscoveredTool,
        );
      } else if (game.queryPath !== undefined) {
        const result = await queryByCB(game);
        if (!result) return undefined;

        return await handleDiscoveredGame(
          game,
          result.gamePath,
          result.gameStoreId,
          discoveredGames,
          onDiscoveredGame,

