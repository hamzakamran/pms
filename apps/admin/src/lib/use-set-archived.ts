import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

/** Archives or restores the record at an API path, then refreshes the given queries. */
export function useSetArchived(path: string, refresh: QueryKey[]) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (archived: boolean) =>
      api.post<unknown>(`${path}/${archived ? 'archive' : 'restore'}`),
    onSuccess: () =>
      Promise.all(refresh.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
}
