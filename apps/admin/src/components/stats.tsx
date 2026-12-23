import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Skeleton } from '@/components/skeleton';

export type Stat = {
  label: string;
  /** Leave undefined while it loads. */
  value: ReactNode;
  /** Puts the figure in context, below it. */
  detail?: ReactNode;
  /** The page that explains the figure. */
  to?: string;
};

/** The main figures at the top of a page. */
export function Stats({ items }: { items: Stat[] }) {
  return (
    <dl className="surface grid grid-cols-2 gap-px bg-border md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
      {items.map(({ label, value, detail, to }) => (
        <div
          key={label}
          className={cn(
            'relative grid min-w-0 content-start gap-1 bg-card px-4 py-3.5 max-md:odd:last:col-span-2 md:px-5 md:py-4',
            to && 'transition-colors duration-120 hover:bg-background',
          )}
        >
          <dt className="type-meta text-muted-foreground">
            {to ? (
              <Link
                to={to}
                className="outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
              >
                {label}
              </Link>
            ) : (
              label
            )}
          </dt>
          <dd className="type-figure">
            {value === undefined ? <Skeleton className="my-1.5 h-4 w-20" /> : value}
          </dd>
          {detail && <dd className="type-meta text-muted-foreground">{detail}</dd>}
        </div>
      ))}
    </dl>
  );
}
