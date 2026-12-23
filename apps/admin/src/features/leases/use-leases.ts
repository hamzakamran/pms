import type {
  Lease,
  LeaseDetail,
  LeaseInput,
  LeaseTerms,
  LedgerEntry,
  LedgerEntryInput,
  MoveOutInput,
  RentCollectionRow,
  RentOverview,
} from '@pms/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { dashboardKey, leasesKey, rentKey } from '@/lib/query-client';

/** What to refresh after any change to a lease or its ledger. */
export const leaseRefreshKeys = [leasesKey, rentKey, dashboardKey];

/** Every lease, newest first, including archived ones. */
export const useLeases = () =>
  useQuery({ queryKey: leasesKey, queryFn: () => api.get<Lease[]>('/leases') });

export const useLease = (id: string) =>
  useQuery({
    queryKey: [...leasesKey, id],
    queryFn: () => api.get<LeaseDetail>(`/leases/${id}`),
  });

export const useRent = () =>
  useQuery({ queryKey: rentKey, queryFn: () => api.get<RentOverview>('/rent') });

/** Under `rentKey`, so payments and lease changes refresh it. Time alone makes rent late, so it reloads on each visit. */
export const useRentCollection = () =>
  useQuery({
    queryKey: [...rentKey, 'collection'],
    queryFn: () => api.get<RentCollectionRow[]>('/rent/collection'),
    staleTime: 0,
  });

function useLeaseMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all(leaseRefreshKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
}

export const useCreateLease = () =>
  useLeaseMutation((input: LeaseInput) => api.post<LeaseDetail>('/leases', input));

export const useUpdateLease = (id: string) =>
  useLeaseMutation((terms: LeaseTerms) => api.put<LeaseDetail>(`/leases/${id}`, terms));

export const useRenewLease = (id: string) =>
  useLeaseMutation((terms: LeaseTerms) => api.post<LeaseDetail>(`/leases/${id}/renew`, terms));

export const useSaveMoveOut = (id: string) =>
  useLeaseMutation((input: MoveOutInput) => api.put<LeaseDetail>(`/leases/${id}/move-out`, input));

export const useUndoMoveOut = (id: string) =>
  useLeaseMutation(() => api.post<LeaseDetail>(`/leases/${id}/undo-move-out`));

/** Adds to a lease's ledger, or updates an entry when given its id. */
export const useSaveLedgerEntry = (leaseId: string, entryId?: string) =>
  useLeaseMutation((input: LedgerEntryInput) =>
    entryId
      ? api.put<LedgerEntry>(`/ledger-entries/${entryId}`, input)
      : api.post<LedgerEntry>(`/leases/${leaseId}/entries`, input),
  );
