import type { ReactNode } from 'react';

type Props = {
  title: string;
  /** What to do next. */
  children?: ReactNode;
  action?: ReactNode;
};

/** Stands in for a list that has nothing in it yet. */
export function EmptyState({ title, children, action }: Props) {
  return (
    <div className="surface grid justify-items-start gap-4 px-4 py-5 md:px-5">
      <div className="grid gap-0.5">
        <p className="font-medium">{title}</p>
        {children && <p className="max-w-prose text-pretty text-muted-foreground">{children}</p>}
      </div>
      {action}
    </div>
  );
}
