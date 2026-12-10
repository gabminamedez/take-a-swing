import Link from "next/link";

import type { RevealedAnswer } from "@/lib/games/play";

type Props = {
  won: boolean;
  tier: string | null;
  points: number;
  answer: RevealedAnswer | null;
  nextGameNumber: number | null;
};

export function ResultBanner({ won, tier, points, answer, nextGameNumber }: Props) {
  return (
    <section
      aria-live="polite"
      className={`tas-card border-4 ${won ? "border-hit" : "border-miss"}`}
    >
      <p className="tas-arcade text-xs">{won ? "Safe!" : "Strike three!"}</p>
      <h2 className="tas-display mt-1 text-[40px] leading-none">{won ? tier : "Struck out"}</h2>
      {won && (
        <p className="mt-2 text-lg">
          <span className="font-semibold">+{points}</span> points
        </p>
      )}
      {answer && (
        <div className="mt-4 flex items-center gap-4">
          {answer.headshotUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={answer.headshotUrl}
              alt=""
              width={72}
              height={72}
              className="h-[72px] w-[72px] shrink-0 border-2 border-line-strong bg-field-sunken object-cover object-top"
            />
          ) : (
            <span aria-hidden="true" className="h-[72px] w-[72px] shrink-0 border-2 border-line-strong bg-field-sunken" />
          )}
          <p className="text-lg leading-6">
            {won ? "You guessed right! It's" : "The mystery player was"}
            <span className="block text-2xl font-semibold">{answer.name}</span>
            <span className="tas-muted text-base">{[answer.team, answer.position].filter(Boolean).join(" · ")}</span>
          </p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {nextGameNumber ? (
          <Link href={`/play/${nextGameNumber}`} className="tas-btn tas-btn--primary">
            Next game · #{nextGameNumber}
          </Link>
        ) : (
          <Link href="/play" className="tas-btn tas-btn--primary">
            All games
          </Link>
        )}
        <Link href="/leaderboard" className="tas-btn">
          Leaderboard
        </Link>
      </div>
    </section>
  );
}
