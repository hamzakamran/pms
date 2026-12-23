import { useSyncExternalStore } from 'react';

export type Toast = {
  id: number;
  message: string;
  tone: 'success' | 'error';
  action?: { label: string; onClick: () => void };
};

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function update(next: Toast[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

/** Confirms something that happened, such as "Payment recorded". Works outside components too. */
export function showToast(
  message: string,
  { tone = 'success', action }: Partial<Pick<Toast, 'tone' | 'action'>> = {},
) {
  // More than a few at once would cover the page.
  update([...toasts.slice(-2), { id: nextId++, message, tone, action }]);
}

export const dismissToast = (id: number) => update(toasts.filter((toast) => toast.id !== id));

export const useToasts = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => toasts,
  );
