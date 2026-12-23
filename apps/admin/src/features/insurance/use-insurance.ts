import type { Policy, PolicyTerms } from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const insuranceKey = ['insurance'];

/** Every policy, latest end date first, including archived ones. */
export const useInsurance = () =>
  useQuery({ queryKey: insuranceKey, queryFn: () => api.get<Policy[]>('/insurance') });

/** Adds a policy to a property, or updates one when given its id. */
export function useSavePolicy(propertyId: string, policyId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (terms: PolicyTerms) =>
      policyId
        ? api.put<Policy>(`/insurance/${policyId}`, terms)
        : api.post<Policy>('/insurance', { ...terms, propertyId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: insuranceKey }),
  });
}
