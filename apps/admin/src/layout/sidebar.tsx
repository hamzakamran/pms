import { hasRole, ROLE_LABELS } from '@pms/shared';
import { cn } from 'cn';
import {
  ChevronsUpDown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserPlus,
} from 'lucide-react';
import { type ReactElement, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/ui/button';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { Tooltip } from '@/components/ui/tooltip';
import { useCurrentUser, useSignOut } from '@/features/auth/use-auth';
import { showToast } from '@/lib/toast';
import { useMediaQuery } from '@/lib/use-media-query';
import { BrandMark } from './brand';
import { isInSection, navGroups, type NavItem, settingsItem } from './navigation';

const STORAGE_KEY = 'sidebar';

/** Narrow windows always get the icon rail. Wider ones remember what the person chose. */
function useRail() {
  const hasRoom = useMediaQuery('(min-width: 64rem)');
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEY) === 'rail');
  const toggle = () => {
    localStorage.setItem(STORAGE_KEY, collapsed ? 'full' : 'rail');
    setCollapsed(!collapsed);
  };
  return { rail: collapsed || !hasRoom, toggle: hasRoom ? toggle : null };
}

/** On the rail, icons get their names from a tooltip. */
const WithTooltip = ({
  rail,
  label,
  children,
}: {
  rail: boolean;
  label: string;
  children: ReactElement;
}) => (rail ? <Tooltip label={label}>{children}</Tooltip> : children);

function SidebarLink({ item, rail }: { item: NavItem; rail: boolean }) {
  const { to, label, icon: Icon } = item;
  const active = isInSection(useLocation().pathname, item);
  return (
    <WithTooltip rail={rail} label={label}>
      <Link
        to={to}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'focus-ring flex h-8.5 items-center gap-2.5 rounded-md border border-transparent px-2.5 font-medium transition-colors duration-120',
          active
            ? 'border-border-strong bg-card text-foreground'
            : 'text-muted-foreground hover:bg-border/60 hover:text-foreground',
        )}
      >
        <Icon className={cn('size-4 shrink-0', active && 'text-primary')} aria-hidden />
        <span className={cn('truncate', rail && 'sr-only')}>{label}</span>
      </Link>
    </WithTooltip>
  );
}

function AccountMenu({ rail }: { rail: boolean }) {
  const user = useCurrentUser();
  const signOut = useSignOut();
  return (
    <Menu>
      <MenuTrigger
        aria-label={`Account: ${user.name}`}
        className={cn(
          'focus-ring flex w-full items-center gap-2.5 rounded-md p-1.5 text-left transition-colors duration-120 hover:bg-border/60 data-[state=open]:bg-border/60',
          rail && 'justify-center',
        )}
      >
        <Avatar name={user.name} />
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span className="type-meta block truncate font-medium">{user.name}</span>
              <span className="type-caption block truncate text-muted-foreground">
                {ROLE_LABELS[user.role]}
              </span>
            </span>
            <ChevronsUpDown className="size-3.5 text-muted-foreground" aria-hidden />
          </>
        )}
      </MenuTrigger>
      <MenuContent side="top" align="start" className="w-56">
        <p className="type-meta truncate px-2.5 py-1.5 text-muted-foreground">{user.email}</p>
        <MenuItem asChild>
          <Link to="/settings">
            <Settings aria-hidden />
            Settings
          </Link>
        </MenuItem>
        {hasRole(user.role, 'admin') && (
          <MenuItem asChild>
            <Link to="/settings/people">
              <UserPlus aria-hidden />
              People
            </Link>
          </MenuItem>
        )}
        <MenuItem
          onSelect={() =>
            signOut.mutate(undefined, {
              onError: (error) => showToast(error.message, { tone: 'error' }),
            })
          }
        >
          <LogOut aria-hidden />
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

export function Sidebar() {
  const { rail, toggle } = useRail();
  const ToggleIcon = rail ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = rail ? 'Expand sidebar' : 'Collapse sidebar';
  const toggleButton = toggle && (
    <WithTooltip rail={rail} label={toggleLabel}>
      <Button variant="ghost" size="icon" aria-label={toggleLabel} onClick={toggle}>
        <ToggleIcon aria-hidden />
      </Button>
    </WithTooltip>
  );
  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col overflow-y-auto border-r bg-subtle px-3 pt-4 pb-3 md:flex',
        rail ? 'w-16 items-stretch' : 'w-60',
      )}
    >
      <div className={cn('mb-5 flex items-center', rail ? 'flex-col gap-3' : 'gap-2.5 pl-1.5')}>
        <BrandMark className="size-7" />
        {!rail && (
          <p className="min-w-0 flex-1 truncate font-semibold tracking-tight">Property manager</p>
        )}
        {toggleButton}
      </div>
      <nav aria-label="Main" className="grid gap-5">
        {navGroups.map(({ label, items }) => (
          <div key={label ?? 'top'} className="grid gap-0.5">
            {label && !rail && (
              <p className="type-caption px-2.5 pb-1 text-muted-foreground">{label}</p>
            )}
            {items.map((item) => (
              <SidebarLink key={item.to} item={item} rail={rail} />
            ))}
          </div>
        ))}
      </nav>
      <div className="mt-auto grid gap-2 pt-6">
        <SidebarLink item={settingsItem} rail={rail} />
        <AccountMenu rail={rail} />
      </div>
    </aside>
  );
}
