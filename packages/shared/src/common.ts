import { z } from 'zod';

export const idSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

/** Money is always whole cents. */
export const centsSchema = z.number().int().nonnegative();

/** Calendar dates (lease start, due dates) are YYYY-MM-DD strings, so time zones can't shift them. */
export const dateSchema = z.iso.date();

export const nameSchema = z.string().trim().min(1, 'Required').max(200);
export const notesSchema = z.string().trim().max(5000);
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));
export const phoneSchema = z.string().trim().max(40);

export const addressSchema = z.object({
  line1: nameSchema,
  line2: z.string().trim().max(200).optional(),
  city: nameSchema,
  state: z.string().trim().length(2, 'Use the two-letter state code').toUpperCase(),
  zip: z
    .string()
    .trim()
    .regex(/^\d{5}(-\d{4})?$/, 'Enter a valid ZIP code'),
});
export type Address = z.infer<typeof addressSchema>;

/** Body of every error response from the API. */
export type ApiErrorBody = {
  error: { message: string; fields?: Record<string, string> };
};
