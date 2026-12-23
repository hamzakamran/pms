import {
  isUnfinished,
  WORK_ORDER_STATUS_LABELS,
  type WorkOrder,
  type WorkOrderStatus,
} from '@pms/shared';
import { StatusBadge, type Tone } from '@/components/status-badge';

const TONES: Record<WorkOrderStatus, Tone> = {
  open: 'warning',
  in_progress: 'neutral',
  completed: 'good',
  cancelled: 'neutral',
};

/** The status, plus a flag on urgent work that isn't finished. */
export const WorkOrderBadges = ({ order }: { order: WorkOrder }) => (
  <span className="flex flex-wrap gap-2">
    {order.priority === 'urgent' && isUnfinished(order.status) && (
      <StatusBadge tone="bad">Urgent</StatusBadge>
    )}
    <StatusBadge tone={TONES[order.status]}>{WORK_ORDER_STATUS_LABELS[order.status]}</StatusBadge>
  </span>
);
