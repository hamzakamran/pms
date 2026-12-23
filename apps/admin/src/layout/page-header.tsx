import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

type Props = {
  title: string;
  subtitle?: string;
  /** Badges beside the title. */
  status?: ReactNode;
  /** The list this page belongs to. */
  back?: { to: string; label: string };
  /** Buttons, with the main action last. */
  action?: ReactNode;
};

export function PageHeader({ title, subtitle, status, back, action }: Props) {
  return (
    <header className="mb-6">
      <title>{`${title} | Property manager`}</title>
      {back && (
        <Link
          to={back.to}
          className="focus-ring type-meta -ml-1 inline-flex min-h-11 items-center gap-1 rounded-sm pr-1 font-medium text-muted-foreground transition-colors duration-120 hover:text-foreground md:mb-1.5 md:min-h-6"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex min-h-11 flex-wrap items-start justify-between gap-x-6 gap-y-3 md:min-h-9">
        <div className="min-w-0 max-md:min-w-44 max-md:flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="type-title text-balance">{title}</h1>
            {status}
          </div>
          {subtitle && <p className="mt-0.5 text-muted-foreground">{subtitle}</p>}
        </div>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </div>
    </header>
  );
}
