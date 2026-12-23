import type { Lease, LeaseInput, MoveOutInput } from '@pms/shared';
import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import type { Archivable } from '../lib/records';

type LeaseRecord = Omit<LeaseInput, 'unitId' | 'tenantIds'> & {
  unitId: Types.ObjectId;
  tenantIds: Types.ObjectId[];
  /** Shared by a lease and its renewals: the id of the first one. */
  tenancyId: Types.ObjectId;
  moveOut?: MoveOutInput;
} & Archivable;
export type LeaseDoc = HydratedDocument<LeaseRecord>;

const moveOutSchema = new Schema<MoveOutInput>(
  {
    moveOutDate: { type: String, required: true },
    rentThroughDate: String,
    deductions: [
      {
        _id: false,
        reason: { type: String, required: true },
        amountCents: { type: Number, required: true },
      },
    ],
    depositReturnedCents: { type: Number, required: true },
  },
  { _id: false },
);

const leaseSchema = new Schema<LeaseRecord>(
  {
    unitId: { type: Schema.Types.ObjectId, ref: 'Unit', required: true, index: true },
    tenancyId: { type: Schema.Types.ObjectId, ref: 'Lease', required: true },
    tenantIds: [{ type: Schema.Types.ObjectId, ref: 'Tenant', required: true }],
    startDate: { type: String, required: true },
    endDate: String,
    rentCents: { type: Number, required: true },
    depositCents: { type: Number, required: true },
    dueDay: { type: Number, required: true },
    graceDays: { type: Number, required: true },
    rentTrackedFrom: String,
    moveOut: moveOutSchema,
    archivedAt: Date,
  },
  { timestamps: true },
);

export const LeaseModel = model('Lease', leaseSchema);

type Surroundings = Pick<
  Lease,
  'unitLabel' | 'propertyId' | 'address' | 'tenants' | 'status' | 'lastDay' | 'renewedFrom'
>;

export const toLease = (doc: LeaseDoc, surroundings: Surroundings): Lease => ({
  id: doc._id.toString(),
  tenancyId: doc.tenancyId.toString(),
  unitId: doc.unitId.toString(),
  tenantIds: doc.tenantIds.map(String),
  startDate: doc.startDate,
  endDate: doc.endDate,
  rentCents: doc.rentCents,
  depositCents: doc.depositCents,
  dueDay: doc.dueDay,
  graceDays: doc.graceDays,
  rentTrackedFrom: doc.rentTrackedFrom,
  moveOut: doc.moveOut
    ? {
        moveOutDate: doc.moveOut.moveOutDate,
        rentThroughDate: doc.moveOut.rentThroughDate,
        deductions: doc.moveOut.deductions.map(({ reason, amountCents }) => ({
          reason,
          amountCents,
        })),
        depositReturnedCents: doc.moveOut.depositReturnedCents,
      }
    : null,
  archivedAt: doc.archivedAt?.toISOString() ?? null,
  ...surroundings,
});
