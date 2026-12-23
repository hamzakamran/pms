import { z } from 'zod';
import { centsSchema, dateSchema, nameSchema, type StoredRecord } from './common';
import { addDays, countDays, earliest, latest, nextMonth, withDay } from './dates';
import type { Lease, LeaseTerms } from './lease';

export const PAYMENT_METHODS = ['cash', 'check', 'bank_transfer', 'zelle', 'other'] as const;
export const PAYMENT_METHOD_LABELS: Record<(typeof PAYMENT_METHODS)[number], string> = {
  cash: 'Cash',
  check: 'Check',
  bank_transfer: 'Bank transfer',
  zelle: 'Zelle',
  other: 'Other',
};

const amountSchema = centsSchema.positive('Enter an amount');

export const paymentInputSchema = z.object({
  type: z.literal('payment'),
  date: dateSchema,
  amountCents: amountSchema,
  method: z.enum(PAYMENT_METHODS, 'Choose how it was paid'),
  reference: z.string().trim().max(200).optional(),
});

/** Anything besides monthly rent: late fees, utilities, an opening balance, waived rent. */
export const adjustmentInputSchema = z.object({
  type: z.enum(['charge', 'credit']),
  date: dateSchema,
  amountCents: amountSchema,
  description: nameSchema,
});

export const ledgerEntryInputSchema = z.discriminatedUnion('type', [
  paymentInputSchema,
  adjustmentInputSchema,
]);
export type LedgerEntryInput = z.infer<typeof ledgerEntryInputSchema>;

/** Every entry field in one flat shape. Which ones are set depends on `type`. */
export type LedgerEntryFields = Pick<LedgerEntryInput, 'type' | 'date' | 'amountCents'> &
  Partial<
    Pick<z.infer<typeof paymentInputSchema>, 'method' | 'reference'> &
      Pick<z.infer<typeof adjustmentInputSchema>, 'description'>
  >;
export type LedgerEntry = LedgerEntryFields &
  StoredRecord & { tenancyId: string; recordedByName: string };

type RentCharge = { from: string; to: string; dueDate: string; amountCents: number };

/**
 * The rent charges of one lease, worked out from its terms so none can be missed or duplicated.
 *
 * Rent covers calendar months, or months counted from the start date when rent is due that day.
 * A partial month at either end is charged by the day.
 */
export function rentCharges(
  terms: Pick<LeaseTerms, 'startDate' | 'rentCents' | 'dueDay' | 'rentTrackedFrom'>,
  { lastDay, dueBy }: { lastDay: string | null; dueBy: string },
): RentCharge[] {
  const { startDate, rentCents, dueDay, rentTrackedFrom } = terms;
  const charges: RentCharge[] = [];
  let monthStart = withDay(startDate, Number(startDate.slice(8)) === dueDay ? dueDay : 1);
  for (;;) {
    const following = nextMonth(monthStart);
    const monthEnd = addDays(following, -1);
    const from = latest(monthStart, startDate);
    const to = lastDay === null ? monthEnd : earliest(monthEnd, lastDay);
    if (from > to) break;
    const dueDate = earliest(latest(withDay(monthStart, dueDay), from), to);
    if (dueDate > dueBy) break;
    if (!rentTrackedFrom || dueDate >= rentTrackedFrom) {
      const share = countDays(from, to) / countDays(monthStart, monthEnd);
      charges.push({ from, to, dueDate, amountCents: Math.round(rentCents * share) });
    }
    monthStart = following;
  }
  return charges;
}

export const RENT_STATUSES = ['late', 'partial', 'due', 'paid'] as const;
export type RentStatus = (typeof RENT_STATUSES)[number];
export const RENT_STATUS_LABELS: Record<RentStatus, string> = {
  late: 'Late',
  partial: 'Partly paid',
  due: 'Due',
  paid: 'Paid',
};

export type LedgerLine = {
  key: string;
  kind: 'rent' | 'deduction' | 'deposit' | 'deposit_returned' | LedgerEntryInput['type'];
  date: string;
  /** Positive adds to what the tenant owes; negative reduces it. */
  amountCents: number;
  /** The days a rent charge covers. */
  period?: { from: string; to: string };
  description?: string;
  /** Set on charges. */
  status?: RentStatus;
  /** Set on charges: how much of it money received has covered. */
  paidCents?: number;
  entry?: LedgerEntry;
};

export type Account = {
  /** Oldest first. */
  lines: LedgerLine[];
  /** Positive when the tenant owes money, negative when they have paid ahead or are owed money. */
  balanceCents: number;
  lateCents: number;
  status: RentStatus;
  nextRent: { dueDate: string; amountCents: number } | null;
};

export type AccountLease = LeaseTerms & Pick<Lease, 'id' | 'lastDay' | 'moveOut'>;

const isCharge = ({ kind }: LedgerLine) =>
  kind === 'rent' || kind === 'charge' || kind === 'deduction';

/**
 * The rent ledger of a tenancy. Balances and statuses are always calculated, never stored.
 * `leases` holds the lease and its renewals, oldest first, without archived ones.
 */
export function buildAccount(
  leases: AccountLease[],
  entries: LedgerEntry[],
  today: string,
): Account {
  const lines: LedgerLine[] = [];
  const upcoming: RentCharge[] = [];
  const graceDays = new Map<string, number>();

  for (const lease of leases) {
    const { moveOut } = lease;
    const lastDay = moveOut?.rentThroughDate ?? lease.lastDay;
    for (const charge of rentCharges(lease, { lastDay, dueBy: addDays(today, 62) })) {
      if (charge.dueDate > today) {
        upcoming.push(charge);
        continue;
      }
      const key = `${lease.id}-${charge.from}`;
      graceDays.set(key, lease.graceDays);
      const { from, to, dueDate, amountCents } = charge;
      lines.push({ key, kind: 'rent', date: dueDate, amountCents, period: { from, to } });
    }
    if (moveOut) {
      const date = moveOut.moveOutDate;
      moveOut.deductions.forEach(({ reason, amountCents }, index) =>
        lines.push({
          key: `${lease.id}-deduction-${index}`,
          kind: 'deduction',
          date,
          amountCents,
          description: reason,
        }),
      );
      if (lease.depositCents > 0) {
        lines.push({
          key: `${lease.id}-deposit`,
          kind: 'deposit',
          date,
          amountCents: -lease.depositCents,
        });
      }
      if (moveOut.depositReturnedCents > 0) {
        lines.push({
          key: `${lease.id}-deposit-returned`,
          kind: 'deposit_returned',
          date,
          amountCents: moveOut.depositReturnedCents,
        });
      }
    }
  }
  for (const entry of entries) {
    if (entry.archivedAt) continue;
    lines.push({
      key: entry.id,
      kind: entry.type,
      date: entry.date,
      amountCents: entry.type === 'charge' ? entry.amountCents : -entry.amountCents,
      description: entry.description,
      entry,
    });
  }
  lines.sort((a, b) => a.date.localeCompare(b.date) || Number(isCharge(b)) - Number(isCharge(a)));

  // Money received pays off the oldest charges first.
  let received = 0;
  for (const line of lines) if (!isCharge(line)) received -= line.amountCents;
  const balanceCents = lines.reduce((sum, line) => sum + line.amountCents, 0);
  let lateCents = 0;
  let partlyPaid = false;
  for (const line of lines) {
    if (!isCharge(line)) continue;
    const covered = Math.min(line.amountCents, Math.max(0, received));
    received -= covered;
    line.paidCents = covered;
    const unpaid = line.amountCents - covered;
    if (unpaid === 0) {
      line.status = 'paid';
    } else if (addDays(line.date, graceDays.get(line.key) ?? 0) < today) {
      line.status = 'late';
      lateCents += unpaid;
    } else {
      line.status = covered > 0 ? 'partial' : 'due';
      partlyPaid ||= covered > 0;
    }
  }

  const next = upcoming.sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  return {
    lines,
    balanceCents,
    lateCents,
    status: balanceCents <= 0 ? 'paid' : lateCents > 0 ? 'late' : partlyPaid ? 'partial' : 'due',
    nextRent: next ? { dueDate: next.dueDate, amountCents: next.amountCents } : null,
  };
}

export type LeaseDetail = Lease & {
  /** This lease and its renewals, oldest first, without archived ones. */
  tenancy: Lease[];
  /** Includes archived entries. */
  entries: LedgerEntry[];
  account: Account;
};

export type RentRow = Pick<Account, 'balanceCents' | 'lateCents' | 'status' | 'nextRent'> & {
  lease: Lease;
};
export type RentOverview = { receivedThisMonthCents: number; rows: RentRow[] };

/** The rent that came due at one property in one month, split by where it stands today. */
export type RentCollectionRow = {
  /** The first day of the month. */
  month: string;
  propertyId: string;
  paidCents: number;
  /** Unpaid, but still within the grace period. */
  dueCents: number;
  lateCents: number;
};
