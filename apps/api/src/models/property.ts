import { type Address, type Property, PROPERTY_TYPES, type PropertyInput } from '@pms/shared';
import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import type { Archivable } from '../lib/records';

type PropertyRecord = Omit<PropertyInput, 'ownerId'> & { ownerId: Types.ObjectId } & Archivable;

const addressSchema = new Schema<Address>(
  {
    line1: { type: String, required: true },
    line2: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    zip: { type: String, required: true },
  },
  { _id: false },
);

const propertySchema = new Schema<PropertyRecord>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'Owner', required: true, index: true },
    type: { type: String, enum: PROPERTY_TYPES, required: true },
    nickname: String,
    address: { type: addressSchema, required: true },
    yearBuilt: Number,
    purchaseDate: String,
    purchasePriceCents: Number,
    notes: String,
    archivedAt: Date,
  },
  { timestamps: true },
);

/** Only multi-unit properties have a nickname. */
propertySchema.pre('save', function () {
  if (this.type === 'single_family') this.nickname = undefined;
});

export const PropertyModel = model('Property', propertySchema);

export const toProperty = (
  doc: HydratedDocument<PropertyRecord>,
  { ownerName, unitCount }: Pick<Property, 'ownerName' | 'unitCount'>,
): Property => ({
  id: doc._id.toString(),
  ownerId: doc.ownerId.toString(),
  ownerName,
  type: doc.type,
  nickname: doc.type === 'multi_unit' ? doc.nickname : undefined,
  address: {
    line1: doc.address.line1,
    line2: doc.address.line2,
    city: doc.address.city,
    state: doc.address.state,
    zip: doc.address.zip,
  },
  yearBuilt: doc.yearBuilt,
  purchaseDate: doc.purchaseDate,
  purchasePriceCents: doc.purchasePriceCents,
  notes: doc.notes,
  unitCount,
  archivedAt: doc.archivedAt?.toISOString() ?? null,
});
