import type {
  CreatePropertyInput,
  Property,
  PropertyDetail,
  PropertyInput,
  Unit,
  UnitInput,
} from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { leasesKey, ownersKey, propertiesKey, rentKey, workOrdersKey } from '@/lib/query-client';

/** What to refresh after any property change. Owners show a property count, leases and work orders an address. */
export const propertyRefreshKeys = [propertiesKey, ownersKey, leasesKey, rentKey, workOrdersKey];

/** Every property, including archived ones. */
export const useProperties = () =>
  useQuery({ queryKey: propertiesKey, queryFn: () => api.get<Property[]>('/properties') });

export const useProperty = (id: string) =>
  useQuery({
    queryKey: [...propertiesKey, id],
    queryFn: () => api.get<PropertyDetail>(`/properties/${id}`),
  });

function useRefreshProperties() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(propertyRefreshKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}

export function useCreateProperty() {
  const refresh = useRefreshProperties();
  return useMutation({
    mutationFn: (input: CreatePropertyInput) => api.post<PropertyDetail>('/properties', input),
    onSuccess: refresh,
  });
}

export function useUpdateProperty(id: string) {
  const refresh = useRefreshProperties();
  return useMutation({
    mutationFn: (input: PropertyInput) => api.put<PropertyDetail>(`/properties/${id}`, input),
    onSuccess: refresh,
  });
}

/** Creates a unit, or updates one when given its id. */
export function useSaveUnit(propertyId: string, unitId?: string) {
  const refresh = useRefreshProperties();
  const path = `/properties/${propertyId}/units`;
  return useMutation({
    mutationFn: (input: UnitInput) =>
      unitId ? api.put<Unit>(`${path}/${unitId}`, input) : api.post<Unit>(path, input),
    onSuccess: refresh,
  });
}
