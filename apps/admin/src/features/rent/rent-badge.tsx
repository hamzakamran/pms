import { RENT_STATUS_LABELS, type RentStatus } from '@pms/shared';
import { StatusBadge, type Tone } from '@/components/status-badge';

const TONES: Record<RentStatus, Tone> = {
  late: 'bad',
  partial: 'warning',
  due: 'neutral',
  paid: 'good',
};

export const RentBadge = ({ status }: { status: RentStatus }) => (
  <StatusBadge tone={TONES[status]}>{RENT_STATUS_LABELS[status]}</StatusBadge>
);
