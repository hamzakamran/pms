import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

type Props = {
  title: string;
  subtitle?: string;
  /** The list this page belongs to. */
  back?: { to: string; label: string };
  action?: ReactNode;
};

export function PageHeader({ title, subtitle, back, action }: Props) {
  return (
    <header className="mb-6">
      <title>{`${title} | Property manager`}</title>
      {back && (
        <Link
          to={back.to}
          className="-ml-1 inline-flex min-h-11 items-center gap-1 text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-5" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex min-h-11 items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
          {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}
