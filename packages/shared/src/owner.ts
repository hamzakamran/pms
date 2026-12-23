import { z } from 'zod';
import {
  dateSchema,
  emailSchema,
  nameSchema,
  notesSchema,
  phoneSchema,
  type StoredRecord,
} from './common';

export const OWNER_TYPES = ['llc', 'person'] as const;
export const OWNER_TYPE_LABELS: Record<(typeof OWNER_TYPES)[number], string> = {
  llc: 'LLC',
  person: 'Person',
};

export const OWNER_RELATIONSHIPS = ['family', 'client'] as const;
export const OWNER_RELATIONSHIP_LABELS: Record<(typeof OWNER_RELATIONSHIPS)[number], string> = {
  family: 'Our family',
  client: 'Client',
};

const personSchema = z.object({
  type: z.literal('person'),
  name: nameSchema,
  relationship: z.enum(OWNER_RELATIONSHIPS),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  mailingAddress: z.string().trim().max(500).optional(),
  notes: notesSchema.optional(),
});

export const llcSchema = personSchema.extend({
  type: z.literal('llc'),
  ein: z
    .string()
    .trim()
    .regex(/^\d{2}-\d{7}$/, 'Use the format 12-3456789')
    .optional(),
  formationState: z
    .string()
    .trim()
    .length(2, 'Use the two-letter state code')
    .toUpperCase()
    .optional(),
  formationDate: dateSchema.optional(),
  registeredAgent: nameSchema.optional(),
  nextFilingDate: dateSchema.optional(),
});

export const ownerInputSchema = z.discriminatedUnion('type', [personSchema, llcSchema]);
export type OwnerInput = z.infer<typeof ownerInputSchema>;

/** Every owner field in one flat shape. The LLC fields are only set when `type` is llc. */
export type OwnerFields = Omit<z.infer<typeof llcSchema>, 'type'> & Pick<OwnerInput, 'type'>;
export type Owner = OwnerFields & StoredRecord & { propertyCount: number };
