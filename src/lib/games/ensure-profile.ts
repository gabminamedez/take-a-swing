import { eq } from "drizzle-orm";
import type { User } from "@supabase/supabase-js";

import { getDb } from "@/db";
import { games, players, poolPlayers, poolVersions, profiles } from "@/db/schema";

import { dealGames } from "./shuffle";

const DEMO_GAME_ONE_PLAYER_ID = 660271;

function baseDisplayName(user: User) {
  const meta = user.user_metadata ?? {};
  const raw = (meta.full_name ?? meta.name ?? user.email?.split("@")[0] ?? "Player") as string;
  return raw.trim().slice(0, 40) || "Player";
}

/**
 * Creates the profile and deals the user's shuffled games on first sign-in.
 * Idempotent: if the profile already exists nothing is written.
 */
export async function ensureProfile(user: User): Promise<void> {
  const db = getDb();

  const existing = await db.query.profiles.findFirst({
    where: eq(profiles.id, user.id),
    columns: { id: true },
  });
  if (existing) return;

  await db.transaction(async (tx) => {
    const [pool] = await tx
      .select({ id: poolVersions.id })
      .from(poolVersions)
      .where(eq(poolVersions.status, "active"));
    if (!pool) throw new Error("No active pool version; run the ETL first");

    const base = baseDisplayName(user);
    const taken = await tx.query.profiles.findFirst({
      where: eq(profiles.displayName, base),
      columns: { id: true },
    });
    const displayName = taken ? `${base}-${user.id.slice(0, 4)}` : base;

    // onConflictDoNothing makes concurrent first requests safe: the loser inserts nothing.
    const inserted = await tx
      .insert(profiles)
      .values({
        id: user.id,
        displayName,
        avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
        poolVersionId: pool.id,
      })
      .onConflictDoNothing({ target: profiles.id })
      .returning({ id: profiles.id });
    if (inserted.length === 0) return;

    const pooled = await tx
      .select({ playerId: poolPlayers.playerId })
      .from(poolPlayers)
      .where(eq(poolPlayers.poolVersionId, pool.id));

    // Demo: game 1 is always Shohei Ohtani (MLB person id 660271).
    const [ohtani] = await tx.select({ id: players.id }).from(players).where(eq(players.id, DEMO_GAME_ONE_PLAYER_ID));

    await tx.insert(games).values(
      dealGames(pooled.map((p) => p.playerId), undefined, ohtani?.id).map((g) => ({ userId: user.id, ...g })),
    );
  });
}
