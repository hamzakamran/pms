import type { Unit, UnitInput } from '@pms/shared';
import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import type { Archivable } from '../lib/records';

type UnitRecord = UnitInput & { propertyId: Types.ObjectId } & Archivable;

const unitSchema = new Schema<UnitRecord>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    label: { type: String, required: true },
    bedrooms: Number,
    bathrooms: Number,
    squareFeet: Number,
    archivedAt: Date,
  },
  { timestamps: true },
);

export const UnitModel = model('Unit', unitSchema);

export const toUnit = (doc: HydratedDocument<UnitRecord>): Unit => ({
  id: doc._id.toString(),
  label: doc.label,
  bedrooms: doc.bedrooms,
  bathrooms: doc.bathrooms,
  squareFeet: doc.squareFeet,
  archivedAt: doc.archivedAt?.toISOString() ?? null,
});
