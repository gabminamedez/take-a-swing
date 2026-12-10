"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { attempts, games, players, teams } from "@/db/schema";
import { evaluateGuess } from "@/lib/engine/feedback";
import { MAX_ATTEMPTS, scoreGame } from "@/lib/engine/scoring";
import { ensureProfile } from "@/lib/games/ensure-profile";
import { findNextGame, loadProfile, pickRandomPlayer, type AttemptView, type RevealedAnswer } from "@/lib/games/play";
import { createClient } from "@/lib/supabase/server";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

// ── Player search ────────────────────────────────────────────────

const ACCENTS: [string, string][] = [
  ["áàâäãåā", "a"], ["éèêëē", "e"], ["íìîïī", "i"], ["óòôöõøō", "o"],
  ["úùûüū", "u"], ["ñ", "n"], ["çč", "c"], ["š", "s"], ["ž", "z"],
  ["ýÿ", "y"], ["ł", "l"], ["đ", "d"], ["ğ", "g"],
];
const FROM = ACCENTS.map(([f]) => f).join("");
const TO = ACCENTS.map(([f, t]) => t.repeat(f.length)).join("");

function fold(input: string) {
  return input.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

export type PlayerOption = { id: number; name: string; team: string | null; position: string | null };

export async function searchPlayers(query: string): Promise<PlayerOption[]> {
  if (!(await requireUser())) return [];
  const q = fold(z.string().max(60).catch("").parse(query));
  if (q.length < 2) return [];

  const folded = sql`translate(lower(${players.fullName}), ${FROM}, ${TO})`;
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  return getDb()
    .select({ id: players.id, name: players.fullName, team: teams.abbreviation, position: players.position })
    .from(players)
    .leftJoin(teams, eq(players.teamId, teams.id))
    .where(and(eq(players.active, true), sql`${folded} like ${pattern}`))
    .orderBy(sql`strpos(${folded}, ${q})`, players.fullName)
    .limit(8);
}

export async function randomPlayer(gameNumber: number): Promise<PlayerOption | null> {
  const user = await requireUser();
  if (!user || !Number.isInteger(gameNumber)) return null;
  return pickRandomPlayer(user.id, gameNumber);
}

// ── Guessing ─────────────────────────────────────────────────────

export type GuessResult =
  | {
      ok: true;
      attempt: AttemptView;
      status: "playing" | "won" | "lost";
      attemptsUsed: number;
      points: number;
      tier: string | null;
      answer: RevealedAnswer | null;
      nextGameNumber: number | null;
    }
  | { ok: false; error: string };

const inputSchema = z.object({
  gameNumber: z.number().int().min(1).max(300),
  playerId: z.number().int().positive(),
});

const fail = (error: string): GuessResult => ({ ok: false, error });

export async function submitGuess(gameNumber: number, playerId: number): Promise<GuessResult> {
  const parsed = inputSchema.safeParse({ gameNumber, playerId });
  if (!parsed.success) return fail("Invalid guess.");
  const user = await requireUser();
  if (!user) return fail("Please sign in again.");
  await ensureProfile(user);

  try {
    return await getDb().transaction(async (tx): Promise<GuessResult> => {
      // Row lock serialises concurrent submits for the same game; the unique
      // (game_id, attempt_number) constraint and the 1..5 check are the backstop.
      const [game] = await tx
        .select()
        .from(games)
        .where(and(eq(games.userId, user.id), eq(games.gameNumber, parsed.data.gameNumber)))
        .for("update");
      if (!game) return fail("Game not found.");
      if (game.status === "won" || game.status === "lost") return fail("This game is already over.");
      if (game.attemptsUsed >= MAX_ATTEMPTS) return fail("No at-bats left.");

      const dupe = await tx
        .select({ id: attempts.id })
        .from(attempts)
        .where(and(eq(attempts.gameId, game.id), eq(attempts.playerId, parsed.data.playerId)));
      if (dupe.length > 0) return fail("You already guessed that player.");

      const [guess, answer] = await Promise.all([
        loadProfile(tx, parsed.data.playerId),
        loadProfile(tx, game.answerPlayerId),
      ]);
      if (!guess || !answer) return fail("Player not found.");

      const feedback = evaluateGuess(guess.profile, answer.profile);
      const attemptNumber = game.attemptsUsed + 1;
      const won = guess.id === answer.id;
      const lost = !won && attemptNumber >= MAX_ATTEMPTS;
      const status = won ? "won" : lost ? "lost" : "playing";
      const score = scoreGame(won ? attemptNumber : null);
      const finished = won || lost;

      await tx.insert(attempts).values({
        gameId: game.id,
        attemptNumber,
        kind: "guess",
        playerId: guess.id,
        feedback,
      });
      await tx
        .update(games)
        .set({
          status,
          attemptsUsed: attemptNumber,
          points: finished ? score.points : 0,
          completedAt: finished ? new Date() : null,
        })
        .where(eq(games.id, game.id));

      return {
        ok: true,
        attempt: { attemptNumber, playerId: guess.id, playerName: guess.name, headshotUrl: guess.headshotUrl, feedback },
        status,
        attemptsUsed: attemptNumber,
        points: finished ? score.points : 0,
        tier: finished ? score.tier : null,
        answer: finished
          ? { name: answer.name, team: answer.team, position: answer.profile.position ?? null, headshotUrl: answer.headshotUrl }
          : null,
        nextGameNumber: finished ? await findNextGame(tx, user.id, game.gameNumber) : null,
      };
    });
  } catch (err) {
    // 23505 = unique_violation, 23514 = check_violation (racing submit hit the constraints).
    const code = (err as { code?: string; cause?: { code?: string } }).code ?? (err as { cause?: { code?: string } }).cause?.code;
    if (code === "23505" || code === "23514") return fail("That swing was already taken. Reload to resync.");
    console.error("submitGuess failed", err);
    return fail("Something went wrong. Try again.");
  }
}
