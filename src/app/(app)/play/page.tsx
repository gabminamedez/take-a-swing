import Link from "next/link";
import { redirect } from "next/navigation";

import { GAMES_PER_PAGE, GameGrid } from "@/components/games/game-grid";
import { ensureProfile } from "@/lib/games/ensure-profile";
import { listGames } from "@/lib/games/list";
import { createClient } from "@/lib/supabase/server";

export default async function PlayPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Password sign-in happens client-side and never hits the auth callback, so
  // also ensure the profile here. Idempotent.
  await ensureProfile(user);
  const games = await listGames(user.id);

  const next = games.find((g) => g.status === "new" || g.status === "playing");
  const pages = Math.max(1, Math.ceil(games.length / GAMES_PER_PAGE));
  const { page: pageParam } = await searchParams;
  const requested = Number.parseInt(pageParam ?? "", 10);
  const defaultPage = next ? Math.ceil(next.gameNumber / GAMES_PER_PAGE) : 1;
  const page = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), pages) : defaultPage;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="tas-display text-[40px] leading-none">Play</h1>
          <p className="tas-muted mt-3">Five swings to name the mystery player.</p>
        </div>
        {next ? (
          <Link href={`/play/${next.gameNumber}`} className="tas-btn tas-btn--primary">
            Play next · #{next.gameNumber}
          </Link>
        ) : (
          <p className="tas-arcade text-sm">All 300 games played!</p>
        )}
      </div>
      <GameGrid games={games} page={page} />
    </section>
  );
}
