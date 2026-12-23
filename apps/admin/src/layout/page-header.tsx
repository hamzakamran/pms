import type { ReactNode } from 'react';

type Props = { title: string; action?: ReactNode };

export function PageHeader({ title, action }: Props) {
  return (
    <header className="mb-6 flex min-h-11 items-center justify-between gap-4">
      <title>{`${title} | Property manager`}</title>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {action}
    </header>
  );
}
