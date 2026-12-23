import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { navItems } from '@/layout/navigation';
import { PageHeader } from '@/layout/page-header';

/** Phone only: the sections that don't fit in the bottom bar. */
export function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <ul className="surface divide-y">
        {navItems
          .filter((item) => !item.primary)
          .map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="focus-ring flex h-14 items-center gap-3 px-4 font-medium focus-visible:-outline-offset-2"
              >
                <Icon className="size-5 text-muted-foreground" aria-hidden />
                {label}
                <ChevronRight className="ml-auto size-4 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
      </ul>
    </>
  );
}
