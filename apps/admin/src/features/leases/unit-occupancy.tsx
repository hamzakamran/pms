import { isOccupied } from '@pms/shared';
import { Link } from 'react-router';
import { formatDate, formatMoney, formatNames } from '@/lib/format';
import { useLeases } from './use-leases';

/** Who is in a unit now, for how much and until when, plus who comes next. */
export function UnitOccupancy({ unitId }: { unitId: string }) {
  const { data } = useLeases();
  if (!data) return null;
  const leases = data.filter((lease) => lease.unitId === unitId && !lease.archivedAt);
  const current = leases.find((lease) => isOccupied(lease.status));
  // Leases are newest first, so the last upcoming one is the next to start.
  const next = leases.findLast((lease) => lease.status === 'upcoming');
  return (
    <div>
      {current ? (
        <>
          <Link to={`/leases/${current.id}`} className="underline underline-offset-4">
            {formatNames(current.tenants)}
          </Link>
          <p className="text-sm text-muted-foreground">
            {formatMoney(current.rentCents)} a month,{' '}
            {current.endDate
              ? `${current.status === 'past_end' ? 'ended' : 'until'} ${formatDate(current.lastDay ?? current.endDate)}`
              : 'month to month'}
          </p>
        </>
      ) : (
        <p>Vacant</p>
      )}
      {next && (
        <p className="text-sm text-muted-foreground">
          <Link to={`/leases/${next.id}`} className="underline underline-offset-4">
            Next lease
          </Link>{' '}
          starts {formatDate(next.startDate)}
        </p>
      )}
    </div>
  );
}
