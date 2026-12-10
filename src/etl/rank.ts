import { POOL_PER_TEAM, type PlayerRow, type PoolEntry, type RawSplit } from "./types";

/**
 * Ranking metric (stored as rank_score):
 *  - hitters: plate appearances
 *  - pitchers: batters faced (the pitcher-side equivalent of a plate appearance,
 *    so the two are on a comparable scale)
 *  - two-way players: the larger of the two
 * Top 10 per team; ties broken by MLB id for determinism.
 */
export function playerScores(hitting: RawSplit[], pitching: RawSplit[]): Map<number, number> {
  const scores = new Map<number, number>();
  const bump = (id: number, v: number | undefined) => {
    if (v && v > (scores.get(id) ?? 0)) scores.set(id, v);
  };
  for (const s of hitting) bump(s.player.id, s.stat.plateAppearances);
  for (const s of pitching) bump(s.player.id, s.stat.battersFaced);
  return scores;
}

export function selectPool(players: PlayerRow[], scores: Map<number, number>): PoolEntry[] {
  const byTeam = new Map<number, PlayerRow[]>();
  for (const p of players) {
    if (!p.active || !scores.has(p.id)) continue;
    byTeam.set(p.teamId, [...(byTeam.get(p.teamId) ?? []), p]);
  }
  const pool: PoolEntry[] = [];
  for (const [teamId, list] of byTeam) {
    list
      .sort((a, b) => scores.get(b.id)! - scores.get(a.id)! || a.id - b.id)
      .slice(0, POOL_PER_TEAM)
      .forEach((p, i) =>
        pool.push({ playerId: p.id, teamId, rankInTeam: i + 1, rankScore: scores.get(p.id)! }),
      );
  }
  return pool.sort((a, b) => a.teamId - b.teamId || a.rankInTeam - b.rankInTeam);
}

/** Selection identity: who is in the pool for which team (scores may drift without changing it). */
export function poolSignature(pool: Pick<PoolEntry, "playerId" | "teamId">[]): string {
  return pool.map((p) => `${p.teamId}:${p.playerId}`).sort().join(",");
}
