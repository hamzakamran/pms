import { z } from 'zod';
import {
  type Address,
  centsSchema,
  dateSchema,
  idSchema,
  nameSchema,
  type StoredRecord,
} from './common';

const DUE_DAY_MESSAGE = 'Enter a day from 1 to 28';
const GRACE_DAYS_MESSAGE = 'Enter 0 to 30 days';

const termsSchema = z.object({
  tenantIds: z
    .array(idSchema)
    .min(1, 'Add at least one tenant')
    .refine((ids) => new Set(ids).size === ids.length, 'Each tenant can only be added once'),
  startDate: dateSchema,
  /** Missing means month to month. */
  endDate: dateSchema.optional(),
  rentCents: centsSchema.positive('Enter the monthly rent'),
  depositCents: centsSchema,
  /** Capped at 28 so the due date exists in every month. */
  dueDay: z
    .number(DUE_DAY_MESSAGE)
    .int(DUE_DAY_MESSAGE)
    .min(1, DUE_DAY_MESSAGE)
    .max(28, DUE_DAY_MESSAGE),
  graceDays: z
    .number(GRACE_DAYS_MESSAGE)
    .int(GRACE_DAYS_MESSAGE)
    .min(0, GRACE_DAYS_MESSAGE)
    .max(30, GRACE_DAYS_MESSAGE),
  /** For leases that began before the app was used: rent due earlier counts as settled. */
  rentTrackedFrom: dateSchema.optional(),
});

const endsAfterStart = (lease: { startDate: string; endDate?: string }) =>
  lease.endDate === undefined || lease.endDate > lease.startDate;
const endsAfterStartError = {
  path: ['endDate'],
  message: 'The end date must be after the start date',
};

/** Used to edit and renew. The unit can't change once a lease exists. */
export const leaseTermsSchema = termsSchema.refine(endsAfterStart, endsAfterStartError);
export type LeaseTerms = z.infer<typeof leaseTermsSchema>;

export const leaseInputSchema = termsSchema
  .extend({ unitId: z.string('Choose a unit').pipe(idSchema) })
  .refine(endsAfterStart, endsAfterStartError);
export type LeaseInput = z.infer<typeof leaseInputSchema>;

export const moveOutInputSchema = z.object({
  moveOutDate: dateSchema,
  /** When rent stops, if that isn't the move-out date. */
  rentThroughDate: dateSchema.optional(),
  /** Costs charged to the tenant besides rent, such as cleaning or repairs. */
  deductions: z.array(
    z.object({ reason: nameSchema, amountCents: centsSchema.positive('Enter an amount') }),
  ),
  depositReturnedCents: centsSchema,
});
export type MoveOutInput = z.infer<typeof moveOutInputSchema>;

export const LEASE_STATUSES = ['upcoming', 'active', 'past_end', 'renewed', 'ended'] as const;
export type LeaseStatus = (typeof LEASE_STATUSES)[number];
export const LEASE_STATUS_LABELS: Record<LeaseStatus, string> = {
  upcoming: 'Upcoming',
  active: 'Active',
  past_end: 'Past end date',
  renewed: 'Renewed',
  ended: 'Ended',
};

/** The tenants are living there now. */
export const isOccupied = (status: LeaseStatus) => status === 'active' || status === 'past_end';
/** The lease is running or about to, so its tenants and unit are in use. */
export const isOpen = (status: LeaseStatus) => status === 'upcoming' || isOccupied(status);

export type Lease = LeaseTerms &
  StoredRecord & {
    /** Shared by a lease and all its renewals, which also share one rent ledger. */
    tenancyId: string;
    unitId: string;
    /** null for a single-family home, where the address is enough. */
    unitLabel: string | null;
    propertyId: string;
    address: Address;
    tenants: { id: string; name: string }[];
    status: LeaseStatus;
    /** Last day this lease applies. null while it runs until someone renews it or moves out. */
    lastDay: string | null;
    /** Start date of the lease that renews this one. */
    renewedFrom: string | null;
    moveOut: MoveOutInput | null;
  };
