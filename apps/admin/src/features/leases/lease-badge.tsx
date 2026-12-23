import { LEASE_STATUS_LABELS, type LeaseStatus } from '@pms/shared';
import { StatusBadge, type Tone } from '@/components/status-badge';

const TONES: Record<LeaseStatus, Tone> = {
  upcoming: 'neutral',
  active: 'good',
  past_end: 'warning',
  renewed: 'neutral',
  ended: 'neutral',
};

export const LeaseBadge = ({ status }: { status: LeaseStatus }) => (
  <StatusBadge tone={TONES[status]}>{LEASE_STATUS_LABELS[status]}</StatusBadge>
);
