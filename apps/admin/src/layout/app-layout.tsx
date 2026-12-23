import { Ellipsis } from 'lucide-react';
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useCurrentUser } from '@/features/auth/use-auth';
import { cn } from 'cn';
import { type NavItem, navItems } from './navigation';

function SidebarLink({ to, label, icon: Icon }: NavItem) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'flex h-10 items-center gap-3 rounded-md px-3 font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
          isActive && 'bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary',
        )
      }
    >
      <Icon className="size-5" aria-hidden />
      {label}
    </NavLink>
  );
}

type BottomLinkProps = Omit<NavItem, 'primary'> & { alsoActive?: boolean };

function BottomLink({ to, label, icon: Icon, alsoActive = false }: BottomLinkProps) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'grid h-16 flex-1 content-center justify-items-center gap-1 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
          (isActive || alsoActive) && 'text-primary',
        )
      }
    >
      <Icon className="size-6" aria-hidden />
      {label}
    </NavLink>
  );
}

export function AppLayout() {
  const user = useCurrentUser();
  const { pathname } = useLocation();
  const inMoreSection = navItems.some((item) => !item.primary && pathname.startsWith(item.to));
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r bg-card p-4 md:flex">
        <p className="px-3 pt-2 text-lg font-semibold tracking-tight">Property manager</p>
        <nav aria-label="Main" className="grid gap-1">
          {navItems.map((item) => (
            <SidebarLink key={item.to} {...item} />
          ))}
        </nav>
        <p className="mt-auto truncate px-3 text-sm text-muted-foreground">{user.name}</p>
      </aside>

      <main className="mx-auto w-full max-w-6xl min-w-0 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:p-8">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {navItems
          .filter((item) => item.primary)
          .map((item) => (
            <BottomLink key={item.to} {...item} />
          ))}
        <BottomLink to="/more" label="More" icon={Ellipsis} alsoActive={inMoreSection} />
      </nav>
      <ScrollRestoration />
    </div>
  );
}
