import Link from "next/link";

export default async function GamePage({ params }: { params: Promise<{ gameNumber: string }> }) {
  const { gameNumber } = await params;
  return (
    <section>
      <h1 className="tas-display text-[40px] leading-none">Game {gameNumber}</h1>
      <p className="tas-muted mt-3">The game board lands in a later ticket.</p>
      <Link href="/play" className="tas-btn mt-6">
        Back to games
      </Link>
    </section>
  );
}
