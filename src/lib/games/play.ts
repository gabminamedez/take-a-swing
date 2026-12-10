import { and, asc, eq, ne, inArray, sql } from "drizzle-orm";

import { getDb, type AppDb } from "@/db";
import type { Feedback } from "@/db/feedback";
import { attempts, games, players, poolPlayers, poolVersions, teams } from "@/db/schema";
import type { PlayerProfile } from "@/lib/engine/feedback";
import { scoreGame } from "@/lib/engine/scoring";

import type { GameStatus } from "./list";

type Executor = Pick<AppDb, "select">;

export type AttemptView = {
  attemptNumber: number;
  playerId: number;
  playerName: string;
  headshotUrl: string | null;
  feedback: Feedback;
};

export type RevealedAnswer = {
  name: string;
  team: string | null;
  position: string | null;
  headshotUrl: string | null;
};

/** Everything the client may see about a game. Never contains the answer until the game is over. */
export type GameView = {
  gameNumber: number;
  status: GameStatus;
  points: number;
  tier: string | null;
  attemptsUsed: number;
  attempts: AttemptView[];
  answer: RevealedAnswer | null;
  nextGameNumber: number | null;
};

function ageFrom(birthDate: string | null): number | null {
  if (!birthDate) return null;
  const born = new Date(`${birthDate}T00:00:00Z`);
  if (Number.isNaN(born.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - born.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < born.getUTCMonth() ||
    (now.getUTCMonth() === born.getUTCMonth() && now.getUTCDate() < born.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

/** Loads a player and the team fields the engine needs. `teamName` carries the abbreviation so tiles stay compact. */
export async function loadProfile(db: Executor, playerId: number) {
  const [row] = await db
    .select({
      id: players.id,
      fullName: players.fullName,
      headshotUrl: players.headshotUrl,
      teamId: players.teamId,
      teamAbbr: teams.abbreviation,
      teamFullName: teams.name,
      league: teams.league,
      division: teams.division,
      position: players.position,
      bats: players.bats,
      throws: players.throws,
      jerseyNumber: players.jerseyNumber,
      birthDate: players.birthDate,
      birthRegion: players.birthRegion,
      birthCountry: players.birthCountry,
    })
    .from(players)
    .leftJoin(teams, eq(players.teamId, teams.id))
    .where(eq(players.id, playerId));
  if (!row) return null;

  const profile: PlayerProfile = {
    teamId: row.teamId,
    teamName: row.teamAbbr,
    league: row.league,
    division: row.division,
    position: row.position,
    bats: row.bats,
    throws: row.throws,
    jerseyNumber: row.jerseyNumber,
    birthRegion: row.birthRegion,
    birthCountry: row.birthCountry,
    age: ageFrom(row.birthDate),
  };
  return { id: row.id, name: row.fullName, headshotUrl: row.headshotUrl, team: row.teamFullName, profile };
}

/** Next unfinished game, preferring ones after the current number. */
export async function findNextGame(db: Executor, userId: string, current: number): Promise<number | null> {
  const open = await db
    .select({ gameNumber: games.gameNumber })
    .from(games)
    .where(and(eq(games.userId, userId), inArray(games.status, ["new", "playing"]), ne(games.gameNumber, current)))
    .orderBy(asc(games.gameNumber));
  if (open.length === 0) return null;
  return (open.find((g) => g.gameNumber > current) ?? open[0]).gameNumber;
}

export async function getGameView(userId: string, gameNumber: number): Promise<GameView | null> {
  const db = getDb();
  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.userId, userId), eq(games.gameNumber, gameNumber)));
  if (!game) return null;

  const rows = await db
    .select({
      attemptNumber: attempts.attemptNumber,
      playerId: attempts.playerId,
      playerName: players.fullName,
      headshotUrl: players.headshotUrl,
      feedback: attempts.feedback,
    })
    .from(attempts)
    .innerJoin(players, eq(attempts.playerId, players.id))
    .where(and(eq(attempts.gameId, game.id), eq(attempts.kind, "guess")))
    .orderBy(asc(attempts.attemptNumber));

  const finished = game.status === "won" || game.status === "lost";
  let answer: RevealedAnswer | null = null;
  if (finished) {
    const a = await loadProfile(db, game.answerPlayerId);
    if (a) answer = { name: a.name, team: a.team, position: a.profile.position ?? null, headshotUrl: a.headshotUrl };
  }

  return {
    gameNumber,
    status: game.status as GameStatus,
    points: game.points,
    tier: finished ? scoreGame(game.status === "won" ? game.attemptsUsed : null).tier : null,
    attemptsUsed: game.attemptsUsed,
    attempts: rows.map((r) => ({
      attemptNumber: r.attemptNumber,
      playerId: r.playerId!,
      playerName: r.playerName,
      headshotUrl: r.headshotUrl,
      feedback: r.feedback!,
    })),
    answer,
    nextGameNumber: finished ? await findNextGame(db, userId, gameNumber) : null,
  };
}

export type SamplePlayer = { id: number; name: string; team: string | null; position: string | null };

const SAMPLE_NAMES = ["Shohei Ohtani", "Mike Trout", "Aaron Judge"];

/** Well-known players offered as one-tap guesses for people new to baseball. */
export async function getSamplePlayers(): Promise<SamplePlayer[]> {
  const rows = await getDb()
    .select({ id: players.id, name: players.fullName, team: teams.abbreviation, position: players.position })
    .from(players)
    .leftJoin(teams, eq(players.teamId, teams.id))
    .where(and(eq(players.active, true), inArray(players.fullName, SAMPLE_NAMES)));
  return SAMPLE_NAMES.flatMap((n) => rows.filter((r) => r.name === n).slice(0, 1));
}

/** Random not-yet-guessed player from the active pool (the recognisable names). */
export async function pickRandomPlayer(userId: string, gameNumber: number): Promise<SamplePlayer | null> {
  const db = getDb();
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.userId, userId), eq(games.gameNumber, gameNumber)));
  if (!game) return null;
  const guessed = db
    .select({ id: attempts.playerId })
    .from(attempts)
    .where(and(eq(attempts.gameId, game.id), eq(attempts.kind, "guess")));
  const [row] = await db
    .select({ id: players.id, name: players.fullName, team: teams.abbreviation, position: players.position })
    .from(poolPlayers)
    .innerJoin(poolVersions, and(eq(poolPlayers.poolVersionId, poolVersions.id), eq(poolVersions.status, "active")))
    .innerJoin(players, eq(poolPlayers.playerId, players.id))
    .leftJoin(teams, eq(players.teamId, teams.id))
    .where(sql`${players.id} not in (${guessed})`)
    .orderBy(sql`random()`)
    .limit(1);
  return row ?? null;
}
