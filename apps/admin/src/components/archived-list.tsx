import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

type FoldedProps = { label: string; count: number; children: ReactNode };

/** History that is worth keeping within reach but not in view. */
export function FoldedList({ label, count, children }: FoldedProps) {
  if (count === 0) return null;
  return (
    <details className="group">
      <summary className="focus-ring inline-flex min-h-11 list-none items-center gap-1.5 rounded-sm font-medium text-muted-foreground transition-colors duration-120 hover:text-foreground md:min-h-8 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-4 transition-transform duration-120 group-open:rotate-90"
          aria-hidden
        />
        {label}
        <span className="font-normal">{count}</span>
      </summary>
      <div className="mt-2.5">{children}</div>
    </details>
  );
}

/** Archived records, folded away at the bottom of a list. */
export const ArchivedList = (props: Omit<FoldedProps, 'label'>) => (
  <FoldedList label="Archived" {...props} />
);
