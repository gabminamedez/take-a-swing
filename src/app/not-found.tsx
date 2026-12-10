import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-md px-4 py-12 text-center">
      <p className="tas-arcade tas-muted text-xs">404</p>
      <h1 className="tas-display mt-2 text-[40px] leading-none">Foul ball</h1>
      <p className="tas-muted mt-4">That page is out of play.</p>
      <Link href="/" className="tas-btn tas-btn--primary mt-8">
        Go home
      </Link>
    </section>
  );
}
