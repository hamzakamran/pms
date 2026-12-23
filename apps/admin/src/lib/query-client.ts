import { QueryCache, QueryClient, MutationCache } from '@tanstack/react-query';
import { ApiError } from './api';

export const dashboardKey = ['dashboard'];
export const meKey = ['me'];
export const ownersKey = ['owners'];
export const propertiesKey = ['properties'];
export const tenantsKey = ['tenants'];
export const leasesKey = ['leases'];
export const rentKey = ['rent'];
export const workOrdersKey = ['work-orders'];

// A 401 anywhere means the session ended, which sends the person back to sign-in.
function handleError(error: Error) {
  if (error instanceof ApiError && error.status === 401) queryClient.setQueryData(meKey, null);
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleError }),
  mutationCache: new MutationCache({ onError: handleError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) =>
        count < 2 && (!(error instanceof ApiError) || error.status === 0 || error.status >= 500),
    },
  },
});
