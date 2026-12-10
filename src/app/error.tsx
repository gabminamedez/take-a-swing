"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto max-w-md px-4 py-12 text-center">
      <h1 className="tas-display text-[40px] leading-none">Error on the play</h1>
      <p className="tas-muted mt-4">Something went wrong. Try again, or head back to the dugout.</p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" onClick={reset} className="tas-btn tas-btn--primary">
          Try again
        </button>
        <Link href="/" className="tas-btn">
          Go home
        </Link>
      </div>
    </section>
  );
}
