import { asc, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { games } from "@/db/schema";

export type GameStatus = "new" | "playing" | "won" | "lost";
export type GameSummary = { gameNumber: number; status: GameStatus; points: number };

/** Lightweight list for the grid. Never selects the answer. */
export async function listGames(userId: string): Promise<GameSummary[]> {
  const rows = await getDb()
    .select({ gameNumber: games.gameNumber, status: games.status, points: games.points })
    .from(games)
    .where(eq(games.userId, userId))
    .orderBy(asc(games.gameNumber));
  return rows as GameSummary[];
}
