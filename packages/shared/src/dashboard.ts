import type { RentRow } from './ledger';
import type { WorkOrder } from './work-order';

/** Reminder emails go out this many days ahead. The dashboard shows everything within the longest. */
export const REMINDER_DAYS = [90, 60, 30] as const;
export const MAX_REMINDER_DAYS = Math.max(...REMINDER_DAYS);

/** Something with an end date that someone has to act on. */
export type Deadline = {
  kind: 'lease' | 'insurance' | 'filing';
  recordId: string;
  date: string;
  /** Negative once the date has passed. */
  daysLeft: number;
  /** The home or LLC it is about. */
  name: string;
  detail: string;
  /** Where to deal with it in the portal. */
  path: string;
};

/** What happens on the date, such as "Lease ends". */
export function describeDeadline({ kind, daysLeft }: Pick<Deadline, 'kind' | 'daysLeft'>) {
  const passed = daysLeft < 0;
  switch (kind) {
    case 'lease':
      return passed ? 'Lease ended' : 'Lease ends';
    case 'insurance':
      return passed ? 'Insurance expired' : 'Insurance expires';
    case 'filing':
      return passed ? 'Annual filing was due' : 'Annual filing due';
  }
}

export type Dashboard = {
  /** Leaves out archived units and properties. */
  units: { total: number; occupied: number };
  receivedThisMonthCents: number;
  lateRent: RentRow[];
  /** Unfinished ones, most urgent first. */
  workOrders: WorkOrder[];
  /** Overdue and upcoming, soonest first. */
  deadlines: Deadline[];
};
