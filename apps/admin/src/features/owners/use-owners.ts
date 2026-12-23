import type { Owner, OwnerInput } from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ownersKey, propertiesKey } from '@/lib/query-client';

/** Every owner, including archived ones. */
export const useOwners = () =>
  useQuery({ queryKey: ownersKey, queryFn: () => api.get<Owner[]>('/owners') });

/** Creates an owner, or updates one when given its id. */
export function useSaveOwner(id?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OwnerInput) =>
      id ? api.put<Owner>(`/owners/${id}`, input) : api.post<Owner>('/owners', input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ownersKey }),
        // Properties show their owner's name.
        queryClient.invalidateQueries({ queryKey: propertiesKey }),
      ]),
  });
}
