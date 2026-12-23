/** How much of what is owed is already late. The figures beside it say the same in words. */
export function OwedBar({ lateCents, owedCents }: { lateCents: number; owedCents: number }) {
  if (owedCents <= 0) return null;
  return (
    <span aria-hidden className="mt-1.5 flex h-1.5 max-w-56 gap-0.5">
      {lateCents > 0 && (
        <span
          className="rounded-[1px] bg-destructive"
          style={{ width: `${Math.min(100, (lateCents / owedCents) * 100)}%` }}
        />
      )}
      {lateCents < owedCents && <span className="flex-1 rounded-[1px] bg-sage-muted" />}
    </span>
  );
}
