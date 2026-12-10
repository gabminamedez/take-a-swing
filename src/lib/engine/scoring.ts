/** Single source of truth for scoring: index = attempt number - 1. */
export const SCORING_TIERS = [
  { name: "Home run", points: 100 },
  { name: "Triple", points: 60 },
  { name: "Double", points: 40 },
  { name: "Single", points: 25 },
  { name: "Infield single", points: 10 },
] as const;

export const STRUCK_OUT = { name: "Struck out", points: 0 } as const;

export const MAX_ATTEMPTS = SCORING_TIERS.length;

export type GameScore = { points: number; tier: string };

/** Score a finished game. `solvedOnAttempt` is 1-based, or null when the game was lost. */
export function scoreGame(solvedOnAttempt: number | null): GameScore {
  const tier =
    solvedOnAttempt !== null && Number.isInteger(solvedOnAttempt)
      ? SCORING_TIERS[solvedOnAttempt - 1]
      : undefined;
  const { name, points } = tier ?? STRUCK_OUT;
  return { points, tier: name };
}
