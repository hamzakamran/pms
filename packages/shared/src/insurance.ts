import { z } from 'zod';
import { centsSchema, dateSchema, idSchema, nameSchema, type StoredRecord } from './common';

export const INSURANCE_TYPES = ['landlord', 'homeowners', 'flood', 'umbrella', 'other'] as const;
export const INSURANCE_TYPE_LABELS: Record<(typeof INSURANCE_TYPES)[number], string> = {
  landlord: 'Landlord',
  homeowners: 'Homeowners',
  flood: 'Flood',
  umbrella: 'Umbrella',
  other: 'Other',
};

const termsSchema = z.object({
  type: z.enum(INSURANCE_TYPES),
  insurer: nameSchema,
  policyNumber: nameSchema,
  startDate: dateSchema,
  endDate: dateSchema,
  coverageCents: centsSchema.optional(),
  deductibleCents: centsSchema.optional(),
  annualPremiumCents: centsSchema.optional(),
  agentContact: z.string().trim().max(500).optional(),
});

const endsAfterStart = (policy: { startDate: string; endDate: string }) =>
  policy.endDate > policy.startDate;
const endsAfterStartError = {
  path: ['endDate'],
  message: 'The end date must be after the start date',
};

/** Used to edit. A policy can't move to another property. */
export const policyTermsSchema = termsSchema.refine(endsAfterStart, endsAfterStartError);
export type PolicyTerms = z.infer<typeof policyTermsSchema>;

export const policyInputSchema = termsSchema
  .extend({ propertyId: idSchema })
  .refine(endsAfterStart, endsAfterStartError);
export type PolicyInput = z.infer<typeof policyInputSchema>;

export type PolicyStatus = 'upcoming' | 'active' | 'expired';

export type Policy = PolicyInput &
  StoredRecord & {
    status: PolicyStatus;
    /** A later policy of the same type covers the property, so this one can lapse. */
    replaced: boolean;
  };
