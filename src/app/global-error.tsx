"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ background: "#020f24", color: "#f4efe4", fontFamily: "system-ui", textAlign: "center", padding: "4rem 1rem" }}>
        <h1>Something went wrong</h1>
        <button type="button" onClick={reset} style={{ marginTop: "1.5rem", padding: "0.75rem 1rem" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
