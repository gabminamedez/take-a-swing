import { notFound, redirect } from "next/navigation";

import { GameClient } from "@/components/game/game-client";
import { ensureProfile } from "@/lib/games/ensure-profile";
import { getGameView, getSamplePlayers } from "@/lib/games/play";
import { createClient } from "@/lib/supabase/server";

export default async function GamePage({ params }: { params: Promise<{ gameNumber: string }> }) {
  const { gameNumber: raw } = await params;
  const gameNumber = /^\d{1,3}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(gameNumber) || gameNumber < 1 || gameNumber > 300) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await ensureProfile(user);

  const [game, samples] = await Promise.all([getGameView(user.id, gameNumber), getSamplePlayers()]);
  if (!game) notFound();

  // key resets client state when navigating between games
  return <GameClient key={game.gameNumber} initial={game} samples={samples} />;
}
