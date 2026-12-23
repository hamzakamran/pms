import { cn } from 'cn';
import { Ellipsis } from 'lucide-react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { isInSection, type NavItem, navItems } from './navigation';
import { Sidebar } from './sidebar';

type BottomLinkProps = Omit<NavItem, 'primary'> & { active: boolean };

function BottomLink({ to, label, icon: Icon, active }: BottomLinkProps) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'focus-ring type-caption grid h-16 flex-1 content-center justify-items-center gap-1 font-medium focus-visible:-outline-offset-2',
        active ? 'text-primary' : 'text-muted-foreground',
      )}
    >
      <span className={cn('rounded-md px-3 py-0.5', active && 'bg-primary-soft')}>
        <Icon className="size-5" aria-hidden />
      </span>
      {label}
    </Link>
  );
}

export function AppLayout() {
  const { pathname } = useLocation();
  const inMoreSection =
    pathname === '/more' || navItems.some((item) => !item.primary && isInSection(pathname, item));
  return (
    <div className="min-h-dvh md:flex">
      <Sidebar />

      <main className="min-w-0 flex-1 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-16 xl:px-10">
        <div className="mx-auto max-w-page">
          <Outlet />
        </div>
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {navItems
          .filter((item) => item.primary)
          .map((item) => (
            <BottomLink key={item.to} {...item} active={isInSection(pathname, item)} />
          ))}
        <BottomLink to="/more" label="More" icon={Ellipsis} active={inMoreSection} />
      </nav>
      <ScrollRestoration />
    </div>
  );
}
