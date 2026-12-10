/** Unbiased in-place-free Fisher-Yates shuffle. `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Deals a shuffled schedule: game numbers 1..N, each mapped to a distinct player. */
export function dealGames(playerIds: readonly number[], random?: () => number) {
  return shuffle(playerIds, random).map((answerPlayerId, i) => ({
    gameNumber: i + 1,
    answerPlayerId,
  }));
}
