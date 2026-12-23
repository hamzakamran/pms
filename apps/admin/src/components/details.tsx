import type { ReactNode } from 'react';

type Item = { label: string; value: ReactNode };

/** Label and value pairs. Empty values show as "Not added" so gaps in the records are visible. */
export function Details({ items }: { items: Item[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-lg border bg-card p-4 md:gap-x-8 lg:grid-cols-3">
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="break-words whitespace-pre-line">
            {value ?? <span className="text-muted-foreground">Not added</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-3">
      <div className="flex min-h-11 items-center justify-between gap-4 md:min-h-9">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
