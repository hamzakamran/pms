import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { navItems } from '@/layout/navigation';
import { PageHeader } from '@/layout/page-header';

/** Phone only: the sections that don't fit in the bottom bar. */
export function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <ul className="divide-y rounded-lg border bg-card">
        {navItems
          .filter((item) => !item.primary)
          .map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className="flex h-14 items-center gap-3 px-4 font-medium">
                <Icon className="size-5 text-muted-foreground" aria-hidden />
                {label}
                <ChevronRight className="ml-auto size-5 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
      </ul>
    </>
  );
}
