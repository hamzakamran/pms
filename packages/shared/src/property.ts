import { z } from 'zod';
import {
  addressSchema,
  centsSchema,
  dateSchema,
  idSchema,
  nameSchema,
  notesSchema,
  type StoredRecord,
} from './common';

export const PROPERTY_TYPES = ['single_family', 'multi_unit'] as const;
export const PROPERTY_TYPE_LABELS: Record<(typeof PROPERTY_TYPES)[number], string> = {
  single_family: 'Single-family home',
  multi_unit: 'Multi-unit',
};

export const propertyInputSchema = z.object({
  ownerId: z.string('Choose an owner').pipe(idSchema),
  type: z.enum(PROPERTY_TYPES),
  nickname: z.string().trim().max(100).optional(),
  address: addressSchema,
  yearBuilt: z
    .number('Enter a year')
    .int()
    .min(1600, 'Enter a valid year')
    .max(2200, 'Enter a valid year')
    .optional(),
  purchaseDate: dateSchema.optional(),
  purchasePriceCents: centsSchema.optional(),
  notes: notesSchema.optional(),
});
export type PropertyInput = z.infer<typeof propertyInputSchema>;

/** Every property has at least one unit; leases attach to units, never to properties. */
export const unitInputSchema = z.object({
  label: nameSchema,
  bedrooms: z.number('Enter a number').int('Enter a whole number').min(0).max(50).optional(),
  bathrooms: z
    .number('Enter a number')
    .multipleOf(0.5, 'Use steps of 0.5')
    .min(0)
    .max(50)
    .optional(),
  squareFeet: z.number('Enter a number').int('Enter a whole number').positive().optional(),
});
export type UnitInput = z.infer<typeof unitInputSchema>;

/** A single-family home's only unit. The portal shows its details without the label. */
export const SINGLE_FAMILY_UNIT_LABEL = 'Main home';

export const MAX_NEW_UNITS = 100;

export const createPropertySchema = propertyInputSchema
  .extend({ units: z.array(unitInputSchema).min(1).max(MAX_NEW_UNITS) })
  .refine((property) => property.type === 'multi_unit' || property.units.length === 1, {
    path: ['type'],
    message: 'A single-family home has exactly one unit',
  });
export type CreatePropertyInput = z.infer<typeof createPropertySchema>;

export type Unit = UnitInput & StoredRecord;
/** `unitCount` leaves out archived units. */
export type Property = PropertyInput & StoredRecord & { ownerName: string; unitCount: number };
export type PropertyDetail = Property & { units: Unit[] };
