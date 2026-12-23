import {
  WORK_ORDER_PRIORITIES,
  WORK_ORDER_SOURCES,
  WORK_ORDER_STATUSES,
  type WorkOrder,
  type WorkOrderInput,
} from '@pms/shared';
import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import type { Archivable } from '../lib/records';

type WorkOrderRecord = Omit<WorkOrderInput, 'propertyId' | 'unitId'> &
  Pick<WorkOrder, 'source' | 'createdByName'> & {
    propertyId: Types.ObjectId;
    unitId?: Types.ObjectId;
  } & Archivable;

const workOrderSchema = new Schema<WorkOrderRecord>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    unitId: { type: Schema.Types.ObjectId, ref: 'Unit' },
    title: { type: String, required: true },
    description: String,
    priority: { type: String, enum: WORK_ORDER_PRIORITIES, required: true },
    status: { type: String, enum: WORK_ORDER_STATUSES, required: true },
    reportedOn: { type: String, required: true },
    completedOn: String,
    vendorName: String,
    costCents: Number,
    source: { type: String, enum: WORK_ORDER_SOURCES, required: true },
    createdByName: { type: String, required: true },
    archivedAt: Date,
  },
  { timestamps: true },
);

export const WorkOrderModel = model('WorkOrder', workOrderSchema);

export const toWorkOrder = (
  doc: HydratedDocument<WorkOrderRecord>,
  { address, unitLabel }: Pick<WorkOrder, 'address' | 'unitLabel'>,
): WorkOrder => ({
  id: doc._id.toString(),
  propertyId: doc.propertyId.toString(),
  address,
  unitId: doc.unitId?.toString(),
  unitLabel,
  title: doc.title,
  description: doc.description,
  priority: doc.priority,
  status: doc.status,
  reportedOn: doc.reportedOn,
  completedOn: doc.completedOn,
  vendorName: doc.vendorName,
  costCents: doc.costCents,
  source: doc.source,
  createdByName: doc.createdByName,
  archivedAt: doc.archivedAt?.toISOString() ?? null,
});
