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

export const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: House, primary: true },
  { to: '/properties', label: 'Properties', icon: Building2, primary: true },
  { to: '/rent', label: 'Rent', icon: HandCoins, primary: true },
  { to: '/work-orders', label: 'Work orders', icon: Wrench, primary: true },
  { to: '/tenants', label: 'Tenants', icon: Users, primary: false },
  { to: '/owners', label: 'Owners', icon: Landmark, primary: false },
  { to: '/settings', label: 'Settings', icon: Settings, primary: false },
];
