import type { Tenant, TenantInput } from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { leasesKey, rentKey, tenantsKey } from '@/lib/query-client';

/** Every tenant, including archived ones. */
export const useTenants = () =>
  useQuery({ queryKey: tenantsKey, queryFn: () => api.get<Tenant[]>('/tenants') });

/** Creates a tenant, or updates one when given its id. */
export function useSaveTenant(id?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TenantInput) =>
      id ? api.put<Tenant>(`/tenants/${id}`, input) : api.post<Tenant>('/tenants', input),
    // Leases and rent show tenant names.
    onSuccess: () =>
      Promise.all(
        [tenantsKey, leasesKey, rentKey].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
