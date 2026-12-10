import { FEEDBACK_ATTRIBUTES, type FeedbackCell } from "@/db/feedback";
import type { AttemptView } from "@/lib/games/play";

const LABELS: Record<(typeof FEEDBACK_ATTRIBUTES)[number], { head: string; name: string }> = {
  team: { head: "TM", name: "Team" },
  league: { head: "LG", name: "League" },
  division: { head: "DIV", name: "Division" },
  position: { head: "POS", name: "Position" },
  bats: { head: "BAT", name: "Bats" },
  throws: { head: "THR", name: "Throws" },
  jerseyNumber: { head: "#", name: "Jersey number" },
  birthCountry: { head: "CTY", name: "Birth country" },
  age: { head: "AGE", name: "Age" },
};

const HINTS: Record<(typeof FEEDBACK_ATTRIBUTES)[number], string> = {
  team: "Green: same team.",
  league: "Green: same league (AL or NL).",
  division: "Green: same division.",
  position: "Green: same position. Yellow: same group (infield, outfield, pitcher, catcher/DH).",
  bats: "Green: same batting hand. Yellow: one of you is a switch hitter.",
  throws: "Green: same throwing hand.",
  jerseyNumber: "Green: same number. Yellow: within 5. Arrow points toward the answer.",
  birthCountry: "Green: same birth country.",
  age: "Green: same age. Yellow: within 2 years. Arrow points toward the answer.",
};

// Name on the left from sm up; stacked above the tiles on phones.
const ROW = "sm:grid sm:grid-cols-[168px_minmax(0,432px)] sm:items-center sm:gap-3";

const RESULT_WORD = { hit: "match", close: "close", miss: "no match" } as const;

function short(attr: (typeof FEEDBACK_ATTRIBUTES)[number], v: FeedbackCell["value"]): string {
  if (v == null || v === "") return "–";
  const s = String(v);
  switch (attr) {
    case "jerseyNumber":
      return `#${s}`;
    case "division":
      return s.replace(/\s+/g, "").slice(0, 3).toUpperCase(); // "AL East" -> "ALE"
    case "birthCountry":
      if (s.length <= 3) return s;
      return s.includes(" ")
        ? s.split(/\s+/).map((w) => w[0]).join("").toUpperCase()
        : s.slice(0, 3).toUpperCase();
    default:
      return s;
  }
}

function Tile({ attr, cell, index, fresh }: { attr: (typeof FEEDBACK_ATTRIBUTES)[number]; cell: FeedbackCell; index: number; fresh: boolean }) {
  const arrow = cell.direction === "higher" ? "▲" : cell.direction === "lower" ? "▼" : null;
  const dirWord = cell.direction ? `, answer is ${cell.direction}` : "";
  return (
    <div
      role="img"
      aria-label={`${LABELS[attr].name}: ${cell.value ?? "unknown"}, ${RESULT_WORD[cell.result]}${dirWord}`}
      className={`tas-tile is-${cell.result}${fresh ? " tas-flip" : ""}`}
      style={fresh ? { animationDelay: `${index * 120}ms` } : undefined}
    >
      <span className="max-w-full truncate px-px">{short(attr, cell.value)}</span>
      {arrow && (
        <span className="tas-tile__arrow" aria-hidden="true">
          {arrow}
        </span>
      )}
    </div>
  );
}

export function GuessBoard({ attempts, freshAttempt }: { attempts: AttemptView[]; freshAttempt: number | null }) {
  return (
    <div className="flex flex-col">
      <div className={ROW}>
        <div className="hidden sm:block" aria-hidden="true" />
        <div className="tas-board">
          {FEEDBACK_ATTRIBUTES.map((a, i) => (
            <div key={a} className="group relative">
              <button
                type="button"
                className="tas-board__head w-full cursor-help"
                aria-label={`${LABELS[a].name}. ${HINTS[a]}`}
              >
                {LABELS[a].head}
              </button>
              <span
                role="tooltip"
                className={`pointer-events-none absolute top-full z-30 mt-1 hidden w-44 border-2 border-line-strong bg-field-raised p-2 text-left text-xs normal-case leading-4 group-hover:block group-focus-within:block ${
                  i < 3 ? "left-0" : i > 5 ? "right-0" : "left-1/2 -translate-x-1/2"
                }`}
                style={{ boxShadow: "var(--shadow-pixel-sm)" }}
              >
                <strong className="block">{LABELS[a].name}</strong>
                {HINTS[a]}
              </span>
            </div>
          ))}
        </div>
      </div>
      {attempts.length === 0 && <p className="tas-muted mt-3">No swings yet. Pick a player to get feedback.</p>}
      <ol className="flex flex-col">
        {attempts.map((a) => (
          <li key={a.attemptNumber} aria-label={`Swing ${a.attemptNumber}: ${a.playerName}`} className={ROW}>
            <div className="my-3 flex items-center gap-3 sm:my-0">
              {a.headshotUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={a.headshotUrl}
                  alt=""
                  width={40}
                  height={40}
                  loading="lazy"
                  className="h-10 w-10 shrink-0 border-2 border-line-strong bg-field-sunken object-cover object-top"
                />
              ) : (
                <span aria-hidden="true" className="h-10 w-10 shrink-0 border-2 border-line-strong bg-field-sunken" />
              )}
              <p className="min-w-0 font-semibold leading-5">
                <span className="tas-arcade block text-[11px] leading-4 text-chalk-muted">Guess #{a.attemptNumber}</span>
                {a.playerName}
              </p>
            </div>
            <div className="tas-board">
              {FEEDBACK_ATTRIBUTES.map((attr, i) => (
                <Tile key={attr} attr={attr} cell={a.feedback[attr]} index={i} fresh={freshAttempt === a.attemptNumber} />
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
