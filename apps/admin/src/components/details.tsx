import { cn } from 'cn';
import type { ReactNode } from 'react';

type Item = { label: string; value: ReactNode };
type DetailsProps = {
  items: Item[];
  /** `list` suits a narrow column, `grid` the full width of a page. */
  layout?: 'list' | 'grid';
};

/** Label and value pairs. Empty values show as "Not added" so gaps in the records are visible. */
export function Details({ items, layout = 'list' }: DetailsProps) {
  const isGrid = layout === 'grid';
  return (
    <dl
      className={cn(
        isGrid
          ? 'grid grid-cols-2 gap-x-6 gap-y-4 px-4 py-4 md:grid-cols-3 md:px-5 lg:grid-cols-4'
          : 'surface divide-y',
      )}
    >
      {items.map(({ label, value }) => (
        <div
          key={label}
          className={cn(
            'min-w-0',
            isGrid ? 'grid content-start gap-0.5' : 'grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-2.5',
          )}
        >
          <dt className={cn('text-muted-foreground', isGrid && 'type-meta')}>{label}</dt>
          <dd className="min-w-0 break-words whitespace-pre-line">
            {value ?? <span className="text-muted-foreground">Not added</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type SectionProps = { title: string; action?: ReactNode; children: ReactNode };

export function Section({ title, action, children }: SectionProps) {
  return (
    <section className="grid min-w-0 content-start gap-2.5">
      <div className="flex min-h-11 items-center justify-between gap-4 md:min-h-8">
        <h2 className="type-heading">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

type DetailLayoutProps = {
  children: ReactNode;
  aside: ReactNode;
  /** Keeps the facts below the work on small screens, for when the work is what people came for. */
  asideLast?: boolean;
};

/**
 * A record's page: the work on the left, the facts about it on the right. On small screens the
 * facts come first, because the lists below them can be long.
 */
export function DetailLayout({ children, aside, asideLast = false }: DetailLayoutProps) {
  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="grid min-w-0 content-start gap-8">{children}</div>
      <div className={cn('grid min-w-0 content-start gap-8', !asideLast && 'max-xl:order-first')}>
        {aside}
      </div>
    </div>
  );
}
