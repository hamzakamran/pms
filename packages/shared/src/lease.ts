import { z } from 'zod';
import {
  centsSchema,
  dateSchema,
  emailSchema,
  idSchema,
  nameSchema,
  notesSchema,
  phoneSchema,
} from './common';

export const tenantInputSchema = z.object({
  name: nameSchema,
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  notes: notesSchema.optional(),
});
export type TenantInput = z.infer<typeof tenantInputSchema>;

export const leaseInputSchema = z
  .object({
    unitId: idSchema,
    tenantIds: z.array(idSchema).min(1, 'Add at least one tenant'),
    startDate: dateSchema,
    /** null means month to month. */
    endDate: dateSchema.nullable(),
    rentCents: centsSchema.positive('Enter the monthly rent'),
    depositCents: centsSchema,
    /** Capped at 28 so the due date exists in every month. */
    dueDay: z.number().int().min(1).max(28),
    graceDays: z.number().int().min(0).max(30),
  })
  .refine((lease) => lease.endDate === null || lease.endDate > lease.startDate, {
    path: ['endDate'],
    message: 'The end date must be after the start date',
  });
export type LeaseInput = z.infer<typeof leaseInputSchema>;

export const moveOutInputSchema = z.object({
  moveOutDate: dateSchema,
  depositReturnedCents: centsSchema,
  deductions: z.array(z.object({ reason: nameSchema, amountCents: centsSchema.positive() })),
});
export type MoveOutInput = z.infer<typeof moveOutInputSchema>;

export const PAYMENT_METHODS = ['cash', 'check', 'bank_transfer', 'zelle', 'other'] as const;

export const paymentInputSchema = z.object({
  leaseId: idSchema,
  receivedOn: dateSchema,
  amountCents: centsSchema.positive('Enter an amount'),
  method: z.enum(PAYMENT_METHODS),
  reference: z.string().trim().max(200).optional(),
});
export type PaymentInput = z.infer<typeof paymentInputSchema>;
