import type { ReactNode } from 'react';

type Item = { label: string; value: ReactNode };

/** The main figures at the top of a page. */
export function Stats({ items }: { items: Item[] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-xl font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
