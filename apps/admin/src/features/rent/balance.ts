import type { LeaseStatus } from '@pms/shared';
import { formatMoney } from '@/lib/format';

/** Says in words who owes whom. */
export function describeBalance(balanceCents: number, leaseStatus: LeaseStatus) {
  if (balanceCents > 0) return `${formatMoney(balanceCents)} owed`;
  if (balanceCents === 0) return 'Nothing owed';
  const amount = formatMoney(-balanceCents);
  return leaseStatus === 'ended' ? `${amount} to return` : `${amount} paid ahead`;
}
