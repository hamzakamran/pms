import {
  Building2,
  HandCoins,
  House,
  Landmark,
  type LucideIcon,
  Settings,
  Users,
  Wrench,
} from 'lucide-react';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the phone's bottom bar; the rest go under More. */
  primary: boolean;
};

type NavGroup = { label?: string; items: NavItem[] };

/** The records first, then the daily work on them. */
export const navGroups: NavGroup[] = [
  { items: [{ to: '/', label: 'Dashboard', icon: House, primary: true }] },
  {
    label: 'Portfolio',
    items: [
      { to: '/properties', label: 'Properties', icon: Building2, primary: true },
      { to: '/tenants', label: 'Tenants', icon: Users, primary: false },
      { to: '/owners', label: 'Owners', icon: Landmark, primary: false },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/rent', label: 'Rent', icon: HandCoins, primary: true },
      { to: '/work-orders', label: 'Work orders', icon: Wrench, primary: true },
    ],
  },
];

export const settingsItem: NavItem = {
  to: '/settings',
  label: 'Settings',
  icon: Settings,
  primary: false,
};

export const navItems = [...navGroups.flatMap(({ items }) => items), settingsItem];

/** Leases have no entry of their own, so they count as part of properties. */
export const isInSection = (pathname: string, { to }: Pick<NavItem, 'to'>) =>
  to === '/'
    ? pathname === '/'
    : pathname === to ||
      pathname.startsWith(`${to}/`) ||
      (to === '/properties' && pathname.startsWith('/leases/'));
