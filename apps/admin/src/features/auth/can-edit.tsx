import { hasRole } from '@pms/shared';
import type { ReactNode } from 'react';
import { useCurrentUser } from './use-auth';

/** Shows its children only to people who may change records. */
export function CanEdit({ children }: { children: ReactNode }) {
  return hasRole(useCurrentUser().role, 'manager') ? children : null;
}
