import { z } from 'zod';
import {
  addressSchema,
  dateSchema,
  emailSchema,
  nameSchema,
  notesSchema,
  phoneSchema,
} from './common';

const ownerBase = z.object({
  name: nameSchema,
  relationship: z.enum(['family', 'client']),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  mailingAddress: addressSchema.optional(),
  notes: notesSchema.optional(),
});

export const ownerInputSchema = z.discriminatedUnion('type', [
  ownerBase.extend({ type: z.literal('person') }),
  ownerBase.extend({
    type: z.literal('llc'),
    ein: z
      .string()
      .trim()
      .regex(/^\d{2}-\d{7}$/, 'Use the format 12-3456789')
      .optional(),
    formationState: z.string().trim().length(2).toUpperCase().optional(),
    formationDate: dateSchema.optional(),
    registeredAgent: nameSchema.optional(),
    nextFilingDate: dateSchema.optional(),
  }),
]);
export type OwnerInput = z.infer<typeof ownerInputSchema>;
