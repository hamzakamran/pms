import { z } from 'zod';
import {
  addressSchema,
  centsSchema,
  dateSchema,
  idSchema,
  nameSchema,
  notesSchema,
} from './common';

export const PROPERTY_TYPES = ['single_family', 'multi_unit'] as const;

export const propertyInputSchema = z.object({
  ownerId: idSchema,
  type: z.enum(PROPERTY_TYPES),
  nickname: z.string().trim().max(100).optional(),
  address: addressSchema,
  yearBuilt: z.number().int().min(1600).max(2200).optional(),
  purchaseDate: dateSchema.optional(),
  purchasePriceCents: centsSchema.optional(),
  notes: notesSchema.optional(),
});
export type PropertyInput = z.infer<typeof propertyInputSchema>;

/** Every property has at least one unit; leases attach to units, never to properties. */
export const unitInputSchema = z.object({
  propertyId: idSchema,
  label: nameSchema,
  bedrooms: z.number().int().min(0).max(50).optional(),
  bathrooms: z.number().multipleOf(0.5).min(0).max(50).optional(),
  squareFeet: z.number().int().positive().optional(),
});
export type UnitInput = z.infer<typeof unitInputSchema>;
