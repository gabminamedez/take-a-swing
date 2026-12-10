import Link from "next/link";

import type { GameStatus, GameSummary } from "@/lib/games/list";

export const GAMES_PER_PAGE = 60;

const STATE_STYLES: Record<GameStatus, string> = {
  new: "bg-field-sunken text-chalk border-line-strong",
  playing: "bg-close text-mlb-navy border-mlb-navy",
  won: "bg-hit text-mlb-navy border-mlb-navy",
  lost: "bg-miss text-on-red border-line-strong",
};

function sublabel(g: GameSummary) {
  if (g.status === "won") return `${g.points}`;
  if (g.status === "lost") return "K";
  if (g.status === "playing") return "···";
  return "";
}

export function GameGrid({ games, page }: { games: GameSummary[]; page: number }) {
  const pages = Math.max(1, Math.ceil(games.length / GAMES_PER_PAGE));
  const slice = games.slice((page - 1) * GAMES_PER_PAGE, page * GAMES_PER_PAGE);

  return (
    <div>
      <ul className="grid grid-cols-6 gap-1 sm:grid-cols-12">
        {slice.map((g) => (
          <li key={g.gameNumber}>
            <Link
              href={`/play/${g.gameNumber}`}
              aria-label={`Game ${g.gameNumber}, ${g.status}${g.status === "won" ? `, ${g.points} points` : ""}`}
              className={`tas-arcade flex aspect-square flex-col items-center justify-center border-2 text-xs leading-tight ${STATE_STYLES[g.status]}`}
            >
              <span>{g.gameNumber}</span>
              <span className="text-[10px] leading-3">{sublabel(g) || " "}</span>
            </Link>
          </li>
        ))}
      </ul>

      <nav aria-label="Game pages" className="mt-4 flex flex-wrap items-center gap-2">
        {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
          <Link
            key={p}
            href={`/play?page=${p}`}
            aria-current={p === page ? "page" : undefined}
            className={`tas-arcade border-2 px-3 py-1 text-xs ${
              p === page ? "border-close text-chalk" : "border-line-strong text-chalk-muted"
            }`}
          >
            {(p - 1) * GAMES_PER_PAGE + 1}–{Math.min(p * GAMES_PER_PAGE, games.length)}
          </Link>
        ))}
      </nav>

      <dl className="tas-muted mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <div>New</div>
        <div>··· In progress</div>
        <div>Number = points won</div>
        <div>K = struck out</div>
      </dl>
    </div>
  );
}
