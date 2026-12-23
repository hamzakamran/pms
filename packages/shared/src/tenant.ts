import { z } from 'zod';
import { emailSchema, nameSchema, notesSchema, phoneSchema, type StoredRecord } from './common';

export const tenantInputSchema = z.object({
  name: nameSchema,
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  notes: notesSchema.optional(),
});
export type TenantInput = z.infer<typeof tenantInputSchema>;
export type Tenant = TenantInput & StoredRecord;
