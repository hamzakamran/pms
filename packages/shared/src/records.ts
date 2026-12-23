import { z } from 'zod';
import { centsSchema, dateSchema, idSchema, nameSchema, notesSchema } from './common';

export const insurancePolicyInputSchema = z
  .object({
    propertyId: idSchema,
    insurer: nameSchema,
    policyNumber: nameSchema,
    type: z.enum(['landlord', 'homeowners', 'flood', 'umbrella', 'other']),
    coverageCents: centsSchema.optional(),
    deductibleCents: centsSchema.optional(),
    annualPremiumCents: centsSchema.optional(),
    startDate: dateSchema,
    endDate: dateSchema,
    agentContact: z.string().trim().max(500).optional(),
  })
  .refine((policy) => policy.endDate > policy.startDate, {
    path: ['endDate'],
    message: 'The end date must be after the start date',
  });
export type InsurancePolicyInput = z.infer<typeof insurancePolicyInputSchema>;

export const WORK_ORDER_STATUSES = ['open', 'in_progress', 'completed', 'cancelled'] as const;

/** `source` (admin or tenant) is set by the API, not by the form. */
export const workOrderInputSchema = z.object({
  propertyId: idSchema,
  unitId: idSchema.optional(),
  title: nameSchema,
  description: notesSchema.optional(),
  status: z.enum(WORK_ORDER_STATUSES),
  priority: z.enum(['low', 'normal', 'urgent']),
  reportedOn: dateSchema,
  completedOn: dateSchema.optional(),
  vendorName: z.string().trim().max(200).optional(),
  costCents: centsSchema.optional(),
});
export type WorkOrderInput = z.infer<typeof workOrderInputSchema>;
