import { INSURANCE_TYPES, type Policy, type PolicyInput } from '@pms/shared';
import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import type { Archivable } from '../lib/records';

type PolicyRecord = Omit<PolicyInput, 'propertyId'> & { propertyId: Types.ObjectId } & Archivable;
export type PolicyDoc = HydratedDocument<PolicyRecord>;

const policySchema = new Schema<PolicyRecord>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    type: { type: String, enum: INSURANCE_TYPES, required: true },
    insurer: { type: String, required: true },
    policyNumber: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    coverageCents: Number,
    deductibleCents: Number,
    annualPremiumCents: Number,
    agentContact: String,
    archivedAt: Date,
  },
  { timestamps: true },
);

export const PolicyModel = model('InsurancePolicy', policySchema);

export const toPolicy = (
  doc: PolicyDoc,
  { status, replaced }: Pick<Policy, 'status' | 'replaced'>,
): Policy => ({
  id: doc._id.toString(),
  propertyId: doc.propertyId.toString(),
  type: doc.type,
  insurer: doc.insurer,
  policyNumber: doc.policyNumber,
  startDate: doc.startDate,
  endDate: doc.endDate,
  coverageCents: doc.coverageCents,
  deductibleCents: doc.deductibleCents,
  annualPremiumCents: doc.annualPremiumCents,
  agentContact: doc.agentContact,
  archivedAt: doc.archivedAt?.toISOString() ?? null,
  status,
  replaced,
});
