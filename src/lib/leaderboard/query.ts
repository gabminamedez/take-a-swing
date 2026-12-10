import { sql } from "drizzle-orm";

import { getDb } from "@/db";

export const STATS = ["total", "per-game", "win-pct", "homers"] as const;
export type Stat = (typeof STATS)[number];

export const MIN_GAMES_FOR_RATES = 5;
export const TOP_N = 25;

export const STAT_META: Record<Stat, { label: string; column: string; heading: string; suffix: string; rate: boolean }> = {
  total: { label: "Total", column: "total_points", heading: "Pts", suffix: "", rate: false },
  "per-game": { label: "Per game", column: "points_per_game", heading: "Pts/G", suffix: "", rate: true },
  "win-pct": { label: "Win %", column: "win_pct", heading: "Win %", suffix: "%", rate: true },
  homers: { label: "Homers", column: "home_runs", heading: "HR", suffix: "", rate: false },
};

export type LeaderboardRow = {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  gamesCompleted: number;
  value: number;
  rank: number;
};

export function parseStat(raw: string | undefined): Stat {
  return (STATS as readonly string[]).includes(raw ?? "") ? (raw as Stat) : "total";
}

/**
 * Ranks everyone with a completed game on the chosen stat. Ties break on more
 * games completed, then whoever finished their latest game earliest (i.e. got
 * there first), then user id so the order is always deterministic.
 * Returns the top N plus the current user's row (with real rank) if outside it.
 */
export async function getLeaderboard(stat: Stat, userId: string) {
  const col = sql.raw(STAT_META[stat].column); // from a fixed whitelist, never user input
  const minGames = STAT_META[stat].rate ? MIN_GAMES_FOR_RATES : 1;

  const rows = await getDb().execute<{
    user_id: string;
    display_name: string;
    avatar_url: string | null;
    games_completed: number;
    value: string;
    rank: string;
  }>(sql`
    WITH last_done AS (
      SELECT user_id, MAX(completed_at) AS finished_at
      FROM games WHERE status IN ('won', 'lost') GROUP BY user_id
    ),
    ranked AS (
      SELECT s.user_id, s.display_name, s.avatar_url, s.games_completed,
        s.${col}::float8 AS value,
        ROW_NUMBER() OVER (
          ORDER BY s.${col} DESC, s.games_completed DESC, d.finished_at ASC NULLS LAST, s.user_id
        ) AS rank
      FROM leaderboard_stats s
      LEFT JOIN last_done d ON d.user_id = s.user_id
      WHERE s.games_completed >= ${minGames}
    )
    SELECT * FROM ranked WHERE rank <= ${TOP_N} OR user_id = ${userId}
    ORDER BY rank
  `);

  const all: LeaderboardRow[] = Array.from(rows).map((r) => ({
    userId: r.user_id,
    displayName: r.display_name,
    avatarUrl: r.avatar_url,
    gamesCompleted: r.games_completed,
    value: Number(r.value),
    rank: Number(r.rank),
  }));
  return {
    top: all.filter((r) => r.rank <= TOP_N),
    me: all.find((r) => r.userId === userId && r.rank > TOP_N) ?? null,
  };
}
