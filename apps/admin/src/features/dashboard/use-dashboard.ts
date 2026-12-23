import type { Dashboard } from '@pms/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { dashboardKey } from '@/lib/query-client';

/** Draws on nearly every record, so it reloads on each visit. Only payments can change it in place. */
export const useDashboard = () =>
  useQuery({
    queryKey: dashboardKey,
    queryFn: () => api.get<Dashboard>('/dashboard'),
    staleTime: 0,
  });
