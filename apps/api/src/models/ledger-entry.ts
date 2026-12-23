import { type LedgerEntry, type LedgerEntryFields, PAYMENT_METHODS } from '@pms/shared';
import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import type { Archivable } from '../lib/records';

type LedgerEntryRecord = LedgerEntryFields & {
  tenancyId: Types.ObjectId;
  recordedByName: string;
} & Archivable;

const ledgerEntrySchema = new Schema<LedgerEntryRecord>(
  {
    tenancyId: { type: Schema.Types.ObjectId, ref: 'Lease', required: true, index: true },
    type: { type: String, enum: ['payment', 'charge', 'credit'], required: true },
    date: { type: String, required: true },
    amountCents: { type: Number, required: true },
    method: { type: String, enum: PAYMENT_METHODS },
    reference: String,
    description: String,
    recordedByName: { type: String, required: true },
    archivedAt: Date,
  },
  { timestamps: true },
);

export const LedgerEntryModel = model('LedgerEntry', ledgerEntrySchema);

export const toLedgerEntry = (doc: HydratedDocument<LedgerEntryRecord>): LedgerEntry => ({
  id: doc._id.toString(),
  tenancyId: doc.tenancyId.toString(),
  type: doc.type,
  date: doc.date,
  amountCents: doc.amountCents,
  method: doc.method,
  reference: doc.reference,
  description: doc.description,
  recordedByName: doc.recordedByName,
  archivedAt: doc.archivedAt?.toISOString() ?? null,
});
