import { and, eq, inArray, sql } from "drizzle-orm";
import { players, poolPlayers, poolVersions, teams } from "../db/schema";
import type { Db } from "./db";
import { poolSignature } from "./rank";
import {
  RANKING_METHOD,
  SEASON,
  type Counts,
  type PlayerRow,
  type PoolEntry,
  type TeamRow,
} from "./types";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const CHUNK = 500;
const chunks = <T>(xs: T[]) => Array.from({ length: Math.ceil(xs.length / CHUNK) }, (_, i) => xs.slice(i * CHUNK, (i + 1) * CHUNK));

const teamKey = (t: TeamRow) => JSON.stringify([t.name, t.abbreviation, t.league, t.division]);

/** Upserts teams and players keyed on MLB ids; only inserts/updates rows that actually changed. */
export async function upsertEntities(tx: Tx, teamRows: TeamRow[], playerRows: PlayerRow[]): Promise<Counts> {
  const counts: Counts = { inserted: 0, updated: 0, unchanged: 0 };

  const existingTeams = new Map((await tx.select().from(teams)).map((t) => [t.id, t as TeamRow]));
  const teamChanges = teamRows.filter((t) => {
    const old = existingTeams.get(t.id);
    if (!old) { counts.inserted++; return true; }
    if (teamKey(old) !== teamKey(t)) { counts.updated++; return true; }
    counts.unchanged++;
    return false;
  });
  if (teamChanges.length) {
    await tx.insert(teams).values(teamChanges).onConflictDoUpdate({
      target: teams.id,
      set: {
        name: sql`excluded.name`, abbreviation: sql`excluded.abbreviation`,
        league: sql`excluded.league`, division: sql`excluded.division`,
      },
    });
  }

  const existing = new Map(
    (await tx.select({ id: players.id, hash: players.sourceHash, active: players.active }).from(players)).map((p) => [p.id, p]),
  );
  const changed: PlayerRow[] = [];
  for (const p of playerRows) {
    const old = existing.get(p.id);
    if (!old) { counts.inserted++; changed.push(p); }
    else if (old.hash !== p.sourceHash || !old.active) { counts.updated++; changed.push(p); }
    else counts.unchanged++;
  }
  for (const batch of chunks(changed)) {
    await tx.insert(players).values(batch.map((p) => ({ ...p, age: undefined }))).onConflictDoUpdate({
      target: players.id,
      set: {
        teamId: sql`excluded.team_id`, fullName: sql`excluded.full_name`,
        jerseyNumber: sql`excluded.jersey_number`, position: sql`excluded.position`,
        bats: sql`excluded.bats`, throws: sql`excluded.throws`, birthDate: sql`excluded.birth_date`,
        birthCity: sql`excluded.birth_city`, birthRegion: sql`excluded.birth_region`,
        birthCountry: sql`excluded.birth_country`, headshotUrl: sql`excluded.headshot_url`,
        active: sql`excluded.active`, sourceHash: sql`excluded.source_hash`, updatedAt: sql`now()`,
      },
    });
  }

  // Players that vanished from the feed are retired rather than deleted (games may reference them).
  const seen = new Set(playerRows.map((p) => p.id));
  const gone = [...existing].filter(([id, p]) => p.active && !seen.has(id)).map(([id]) => id);
  for (const batch of chunks(gone)) {
    await tx.update(players).set({ active: false, updatedAt: sql`now()` }).where(inArray(players.id, batch));
  }
  counts.updated += gone.length;

  return counts;
}

/** Creates a new active pool version only when the selection differs from the active one. */
export async function syncPool(
  tx: Tx,
  pool: PoolEntry[],
  runId: string,
): Promise<{ changed: boolean; poolVersionId: number }> {
  const [active] = await tx.select().from(poolVersions).where(eq(poolVersions.status, "active"));
  if (active) {
    const current = await tx.select().from(poolPlayers).where(eq(poolPlayers.poolVersionId, active.id));
    if (active.season === SEASON && poolSignature(current) === poolSignature(pool)) {
      return { changed: false, poolVersionId: active.id };
    }
    await tx.update(poolVersions).set({ status: "retired" }).where(and(eq(poolVersions.id, active.id)));
  }
  const [version] = await tx
    .insert(poolVersions)
    .values({ season: SEASON, ingestionRunId: runId, rankingMethod: RANKING_METHOD, status: "active" })
    .returning({ id: poolVersions.id });
  await tx.insert(poolPlayers).values(
    pool.map((e) => ({ poolVersionId: version.id, playerId: e.playerId, teamId: e.teamId, rankInTeam: e.rankInTeam, rankScore: String(e.rankScore) })),
  );
  return { changed: true, poolVersionId: version.id };
}
