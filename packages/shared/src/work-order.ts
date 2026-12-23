import { z } from 'zod';
import {
  type Address,
  centsSchema,
  dateSchema,
  idSchema,
  nameSchema,
  notesSchema,
  type StoredRecord,
} from './common';

export const WORK_ORDER_STATUSES = ['open', 'in_progress', 'completed', 'cancelled'] as const;
export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];
export const WORK_ORDER_STATUS_LABELS: Record<WorkOrderStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
export const isUnfinished = (status: WorkOrderStatus) =>
  status === 'open' || status === 'in_progress';

/** Most urgent first. */
export const WORK_ORDER_PRIORITIES = ['urgent', 'normal', 'low'] as const;
export const WORK_ORDER_PRIORITY_LABELS: Record<(typeof WORK_ORDER_PRIORITIES)[number], string> = {
  urgent: 'Urgent',
  normal: 'Normal',
  low: 'Low',
};

/** Who asked for the work. The API sets it; `tenant` is for the future tenant app. */
export const WORK_ORDER_SOURCES = ['admin', 'tenant'] as const;

const detailsSchema = z.object({
  /** Missing when the work is for the whole property. */
  unitId: idSchema.optional(),
  title: nameSchema,
  description: notesSchema.optional(),
  priority: z.enum(WORK_ORDER_PRIORITIES),
  status: z.enum(WORK_ORDER_STATUSES),
  reportedOn: dateSchema,
  /** Only kept while the status is completed. */
  completedOn: dateSchema.optional(),
  vendorName: z.string().trim().max(200).optional(),
  costCents: centsSchema.optional(),
});

function checkCompletion(
  order: { status: WorkOrderStatus; reportedOn: string; completedOn?: string },
  context: z.RefinementCtx,
) {
  if (order.status !== 'completed') return;
  const problem = !order.completedOn
    ? 'Enter the date it was completed'
    : order.completedOn < order.reportedOn
      ? 'This is before the work was reported'
      : null;
  if (problem) context.addIssue({ code: 'custom', path: ['completedOn'], message: problem });
}

/** Used to edit. A work order can't move to another property. */
export const workOrderDetailsSchema = detailsSchema.superRefine(checkCompletion);
export type WorkOrderDetails = z.infer<typeof workOrderDetailsSchema>;

export const workOrderInputSchema = detailsSchema
  .extend({ propertyId: z.string('Choose a property').pipe(idSchema) })
  .superRefine(checkCompletion);
export type WorkOrderInput = z.infer<typeof workOrderInputSchema>;

export type WorkOrder = WorkOrderInput &
  StoredRecord & {
    address: Address;
    unitLabel: string | null;
    source: (typeof WORK_ORDER_SOURCES)[number];
    createdByName: string;
  };
