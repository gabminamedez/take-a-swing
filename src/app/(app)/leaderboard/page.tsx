import Link from "next/link";
import { redirect } from "next/navigation";

import { ensureProfile } from "@/lib/games/ensure-profile";
import {
  MIN_GAMES_FOR_RATES,
  STAT_META,
  STATS,
  type LeaderboardRow,
  type Stat,
  getLeaderboard,
  parseStat,
} from "@/lib/leaderboard/query";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

function formatValue(stat: Stat, v: number) {
  const { rate, suffix } = STAT_META[stat];
  return `${rate ? v.toFixed(1) : v}${suffix}`;
}

function Row({ row, stat, isMe }: { row: LeaderboardRow; stat: Stat; isMe: boolean }) {
  return (
    <li
      aria-current={isMe ? "true" : undefined}
      className={cn(
        "flex items-center gap-3 border-b-2 border-line px-3 py-2",
        isMe && "border-l-4 border-l-close bg-field-raised",
      )}
    >
      <span
        className={cn("tas-arcade w-8 shrink-0 text-right text-sm", row.rank <= 3 ? "text-close" : "text-chalk-muted")}
      >
        {row.rank}
      </span>
      {row.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.avatarUrl} alt="" className="size-8 shrink-0 border-2 border-line-strong object-cover" />
      ) : (
        <span
          aria-hidden
          className="tas-arcade flex size-8 shrink-0 items-center justify-center border-2 border-line-strong bg-field-sunken text-xs"
        >
          {row.displayName.slice(0, 1)}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate font-semibold">
        {row.displayName}
        {isMe && <span className="tas-muted font-normal"> (you)</span>}
      </span>
      <span className="tas-display shrink-0 text-3xl leading-none">{formatValue(stat, row.value)}</span>
    </li>
  );
}

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ stat?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await ensureProfile(user);

  const stat = parseStat((await searchParams).stat);
  const { top, me } = await getLeaderboard(stat, user.id);
  const meta = STAT_META[stat];

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="tas-display text-[40px] leading-none">Leaderboard</h1>
        <p className="tas-muted mt-3">Top 25 players by {meta.label.toLowerCase()}.</p>
      </div>

      <nav aria-label="Stat" className="flex flex-wrap gap-2">
        {STATS.map((s) => (
          <Link
            key={s}
            href={`/leaderboard?stat=${s}`}
            aria-current={s === stat ? "page" : undefined}
            className={cn(
              "tas-arcade border-2 px-3 py-2 text-xs",
              s === stat ? "border-close text-chalk" : "border-line-strong text-chalk-muted hover:text-chalk",
            )}
          >
            {STAT_META[s].label}
          </Link>
        ))}
      </nav>

      {meta.rate && (
        <p className="tas-muted text-sm">
          Only players with {MIN_GAMES_FOR_RATES}+ completed games are ranked here.
        </p>
      )}

      {top.length === 0 ? (
        <div className="tas-card text-center">
          <p className="tas-arcade text-sm">No games completed yet</p>
          <p className="tas-muted mt-2">
            {meta.rate
              ? `Nobody has ${MIN_GAMES_FOR_RATES} completed games yet.`
              : "Finish a game to get on the board."}
          </p>
          <Link href="/play" className="tas-btn tas-btn--primary mt-4">
            Play now
          </Link>
        </div>
      ) : (
        <div className="border-2 border-line-strong bg-field-sunken">
          <div className="tas-arcade flex gap-3 border-b-2 border-line-strong px-3 py-2 text-[11px] text-chalk-muted">
            <span className="w-8 text-right">#</span>
            <span className="flex-1 pl-11">Player</span>
            <span>{meta.heading}</span>
          </div>
          <ol>
            {top.map((r) => (
              <Row key={r.userId} row={r} stat={stat} isMe={r.userId === user.id} />
            ))}
          </ol>
          {me && (
            <>
              <div aria-hidden className="tas-muted border-b-2 border-dashed border-line-strong py-1 text-center text-xs">
                ···
              </div>
              <ol>
                <Row row={me} stat={stat} isMe />
              </ol>
            </>
          )}
        </div>
      )}
    </section>
  );
}
