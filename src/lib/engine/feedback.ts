import { FEEDBACK_ATTRIBUTES, type Feedback, type FeedbackCell } from "@/db/feedback";

/** The player attributes the engine compares. Any field may be missing. */
export type PlayerProfile = {
  teamId?: number | null;
  teamName?: string | null;
  league?: string | null;
  division?: string | null;
  position?: string | null;
  bats?: string | null;
  throws?: string | null;
  jerseyNumber?: number | null;
  birthRegion?: string | null;
  birthCountry?: string | null;
  age?: number | null;
};

const JERSEY_CLOSE = 5;
const AGE_CLOSE = 2;

const POSITION_GROUPS: Record<string, string> = {
  "1B": "IF", "2B": "IF", "3B": "IF", SS: "IF", IF: "IF",
  LF: "OF", CF: "OF", RF: "OF", OF: "OF",
  P: "P", SP: "P", RP: "P", TWP: "P",
  C: "C-DH", DH: "C-DH",
};

const miss = (value?: FeedbackCell["value"]): FeedbackCell => ({ value: value ?? null, result: "miss" });

function exact<T extends string | number>(guess: T | null | undefined, answer: T | null | undefined): FeedbackCell {
  if (guess == null || answer == null) return miss(guess);
  return { value: guess, result: guess === answer ? "hit" : "miss" };
}

/** Numeric comparison with a "close" window and an arrow towards the answer. */
function numeric(guess: number | null | undefined, answer: number | null | undefined, closeWithin: number): FeedbackCell {
  if (guess == null || answer == null) return miss(guess);
  if (guess === answer) return { value: guess, result: "hit" };
  return {
    value: guess,
    result: Math.abs(guess - answer) <= closeWithin ? "close" : "miss",
    direction: answer > guess ? "higher" : "lower",
  };
}

function position(guess?: string | null, answer?: string | null): FeedbackCell {
  if (!guess || !answer) return miss(guess);
  if (guess === answer) return { value: guess, result: "hit" };
  const g = POSITION_GROUPS[guess];
  return { value: guess, result: g && g === POSITION_GROUPS[answer] ? "close" : "miss" };
}

function bats(guess?: string | null, answer?: string | null): FeedbackCell {
  if (!guess || !answer) return miss(guess);
  if (guess === answer) return { value: guess, result: "hit" };
  return { value: guess, result: guess === "S" || answer === "S" ? "close" : "miss" };
}

function birthplace(g: PlayerProfile, a: PlayerProfile): FeedbackCell {
  if (!g.birthCountry || !a.birthCountry || g.birthCountry !== a.birthCountry) return miss(g.birthCountry);
  const sameRegion = !!g.birthRegion && g.birthRegion === a.birthRegion;
  return { value: g.birthCountry, result: sameRegion ? "hit" : "close" };
}

/** Compare a guess to the answer. Pure; never throws on missing data. */
export function evaluateGuess(guess: PlayerProfile, answer: PlayerProfile): Feedback {
  const cells: Record<(typeof FEEDBACK_ATTRIBUTES)[number], FeedbackCell> = {
    team: guess.teamId != null && answer.teamId != null
      ? { value: guess.teamName ?? null, result: guess.teamId === answer.teamId ? "hit" : "miss" }
      : miss(guess.teamName),
    league: exact(guess.league, answer.league),
    division: exact(guess.division, answer.division),
    position: position(guess.position, answer.position),
    bats: bats(guess.bats, answer.bats),
    throws: exact(guess.throws, answer.throws),
    jerseyNumber: numeric(guess.jerseyNumber, answer.jerseyNumber, JERSEY_CLOSE),
    birthCountry: birthplace(guess, answer),
    age: numeric(guess.age, answer.age, AGE_CLOSE),
  };
  return cells;
}
