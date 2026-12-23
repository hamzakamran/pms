import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { showToast } from './toast';

export type ArchiveTarget = {
  /** API path of the record, such as /owners/123. */
  path: string;
  refresh: QueryKey[];
  /** What is being archived, such as "property". */
  what: string;
};

/** Archives or restores a record, refreshes the given queries, and offers to undo an archive. */
export function useSetArchived({ path, refresh, what }: ArchiveTarget) {
  const queryClient = useQueryClient();
  const send = async (archived: boolean) => {
    await api.post<unknown>(`${path}/${archived ? 'archive' : 'restore'}`);
    await Promise.all(refresh.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  };
  const confirm = (archived: boolean) => {
    const name = what[0]?.toUpperCase() + what.slice(1);
    showToast(`${name} ${archived ? 'archived' : 'restored'}`, {
      action: archived ? { label: 'Undo', onClick: () => void undo() } : undefined,
    });
  };
  // Not part of the mutation, since the button is often gone by the time this is used.
  const undo = async () => {
    try {
      await send(false);
      confirm(false);
    } catch (error) {
      showToast(error instanceof Error ? error.message : `The ${what} couldn't be restored`, {
        tone: 'error',
      });
    }
  };
  return useMutation({ mutationFn: send, onSuccess: (_, archived) => confirm(archived) });
}
