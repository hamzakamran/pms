import {
  isUnfinished,
  WORK_ORDER_PRIORITY_LABELS,
  WORK_ORDER_STATUS_LABELS,
  type WorkOrder,
  type WorkOrderStatus,
} from '@pms/shared';
import { StatusBadge, type Tone } from '@/components/status-badge';

const TONES: Record<WorkOrderStatus, Tone> = {
  open: 'warning',
  in_progress: 'info',
  completed: 'good',
  cancelled: 'neutral',
};

export const WorkOrderStatusBadge = ({ order }: { order: WorkOrder }) => (
  <StatusBadge tone={TONES[order.status]}>{WORK_ORDER_STATUS_LABELS[order.status]}</StatusBadge>
);

const isPressing = (order: WorkOrder) => order.priority === 'urgent' && isUnfinished(order.status);

/** Flags urgent work until it is finished. Other priorities are plain text. */
export const WorkOrderPriority = ({ order }: { order: WorkOrder }) =>
  isPressing(order) ? (
    <StatusBadge tone="bad">Urgent</StatusBadge>
  ) : (
    <span className="text-muted-foreground">{WORK_ORDER_PRIORITY_LABELS[order.priority]}</span>
  );

/** The status, plus a flag on urgent work that isn't finished. */
export const WorkOrderBadges = ({ order }: { order: WorkOrder }) => (
  <span className="flex flex-wrap items-center gap-2">
    {isPressing(order) && <WorkOrderPriority order={order} />}
    <WorkOrderStatusBadge order={order} />
  </span>
);
