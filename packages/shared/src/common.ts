import { z } from 'zod';

export const idSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

/** Money is always whole cents. */
export const centsSchema = z.number('Enter an amount').int().nonnegative();

/** Calendar dates (lease start, due dates) are YYYY-MM-DD strings, so time zones can't shift them. */
export const dateSchema = z.iso.date('Enter a date');

export const nameSchema = z.string('Required').trim().min(1, 'Required').max(200);
export const notesSchema = z.string().trim().max(5000);
export const emailSchema = z
  .string('Enter a valid email')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email'));
export const phoneSchema = z.string().trim().max(40);

export const addressSchema = z.object({
  line1: nameSchema,
  line2: z.string().trim().max(200).optional(),
  city: nameSchema,
  state: z
    .string('Use the two-letter state code')
    .trim()
    .length(2, 'Use the two-letter state code')
    .toUpperCase(),
  zip: z
    .string('Enter a valid ZIP code')
    .trim()
    .regex(/^\d{5}(-\d{4})?$/, 'Enter a valid ZIP code'),
});
export type Address = z.infer<typeof addressSchema>;

/** Fields on every record that is archived instead of deleted. */
export type StoredRecord = { id: string; archivedAt: string | null };

/** Body of every error response from the API. */
export type ApiErrorBody = {
  error: { message: string; fields?: Record<string, string> };
};
