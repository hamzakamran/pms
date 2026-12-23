import type { ReactNode } from 'react';

/** Archived records, folded away at the bottom of a list. */
export function ArchivedList({ count, children }: { count: number; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <details className="mt-6">
      <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground">
        Archived ({count})
      </summary>
      {children}
    </details>
  );
}
