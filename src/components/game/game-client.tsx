"use client";

import { useMemo, useState, useTransition } from "react";

import {
  randomPlayer,
  submitGuess,
  type PlayerOption,
} from "@/app/(app)/play/[gameNumber]/actions";
import type { GameView, SamplePlayer } from "@/lib/games/play";

import { AtBatMeter } from "./at-bat-meter";
import { GuessBoard } from "./guess-board";
import { PlayerSearch } from "./player-search";
import { ResultBanner } from "./result-banner";

export function GameClient({ initial, samples }: { initial: GameView; samples: SamplePlayer[] }) {
  const [game, setGame] = useState(initial);
  const [fresh, setFresh] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const guessedIds = useMemo(
    () => new Set(game.attempts.map((a) => a.playerId)),
    [game.attempts],
  );
  const finished = game.status === "won" || game.status === "lost";

  function onSelect(p: PlayerOption) {
    if (pending || finished) return;
    setError(null);
    startTransition(async () => {
      const res = await submitGuess(game.gameNumber, p.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFresh(res.attempt.attemptNumber);
      setGame((g) => ({
        ...g,
        status: res.status,
        attemptsUsed: res.attemptsUsed,
        points: res.points,
        tier: res.tier,
        answer: res.answer,
        nextGameNumber: res.nextGameNumber,
        attempts: [...g.attempts, res.attempt],
      }));
    });
  }

  function onRandom() {
    if (pending || finished) return;
    setError(null);
    startTransition(async () => {
      const p = await randomPlayer(game.gameNumber);
      if (!p) {
        setError("Couldn't pick a random player.");
        return;
      }
      onSelect(p);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="tas-display text-[40px] leading-none">
          Game {game.gameNumber}
        </h1>
        <AtBatMeter used={game.attemptsUsed} />
      </div>

      {finished ? (
        <ResultBanner
          won={game.status === "won"}
          tier={game.tier}
          points={game.points}
          answer={game.answer}
          nextGameNumber={game.nextGameNumber}
        />
      ) : (
        <div>
          <PlayerSearch
            guessedIds={guessedIds}
            disabled={pending}
            onSelect={onSelect}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="tas-muted text-sm">Not sure? Try</span>
            {samples.map((p) => (
              <button
                key={p.id}
                type="button"
                className="tas-btn tas-btn--ghost !border-line-strong !px-3 !py-1 !text-xs"
                disabled={pending || guessedIds.has(p.id)}
                onClick={() => onSelect(p)}
              >
                {p.name}
              </button>
            ))}
            <button type="button" className="tas-btn !px-3 !py-1 !text-xs" disabled={pending} onClick={onRandom}>
              🎲 Random player
            </button>
          </div>
          <p className="mt-2 min-h-6 text-sm" role="alert">
            {pending ? <span className="tas-muted">Swinging…</span> : error}
          </p>
        </div>
      )}

      <GuessBoard attempts={game.attempts} freshAttempt={fresh} />

      <dl className="tas-muted flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <div>Green = match</div>
        <div>Yellow = close</div>
        <div>Red = miss</div>
        <div>▲▼ = answer is higher / lower</div>
      </dl>
    </div>
  );
}
