import { MAX_ATTEMPTS } from "@/lib/engine/scoring";

export function AtBatMeter({ used }: { used: number }) {
  const left = Math.max(0, MAX_ATTEMPTS - used);
  return (
    <div className="flex items-center gap-3" role="status" aria-label={`${left} of ${MAX_ATTEMPTS} at-bats remaining`}>
      <span className="tas-arcade text-xs">At-bats</span>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: MAX_ATTEMPTS }, (_, i) => (
          <span
            key={i}
            className={`h-4 w-6 border-2 ${i < used ? "border-line-strong bg-field-sunken" : "border-mlb-navy bg-close"}`}
          />
        ))}
      </div>
      <span className="tas-muted text-sm">{left} left</span>
    </div>
  );
}
