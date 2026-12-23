import { type Owner, OWNER_RELATIONSHIPS, OWNER_TYPES, type OwnerFields } from '@pms/shared';
import { type HydratedDocument, model, Schema } from 'mongoose';
import type { Archivable } from '../lib/records';

type OwnerRecord = OwnerFields & Archivable;

const ownerSchema = new Schema<OwnerRecord>(
  {
    type: { type: String, enum: OWNER_TYPES, required: true },
    name: { type: String, required: true },
    relationship: { type: String, enum: OWNER_RELATIONSHIPS, required: true },
    email: String,
    phone: String,
    mailingAddress: String,
    notes: String,
    ein: String,
    formationState: String,
    formationDate: String,
    registeredAgent: String,
    nextFilingDate: String,
    archivedAt: Date,
  },
  { timestamps: true },
);

export const OwnerModel = model('Owner', ownerSchema);

export const toOwner = (doc: HydratedDocument<OwnerRecord>, propertyCount: number): Owner => ({
  id: doc._id.toString(),
  type: doc.type,
  name: doc.name,
  relationship: doc.relationship,
  email: doc.email,
  phone: doc.phone,
  mailingAddress: doc.mailingAddress,
  notes: doc.notes,
  ein: doc.ein,
  formationState: doc.formationState,
  formationDate: doc.formationDate,
  registeredAgent: doc.registeredAgent,
  nextFilingDate: doc.nextFilingDate,
  propertyCount,
  archivedAt: doc.archivedAt?.toISOString() ?? null,
});
