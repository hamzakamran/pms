import { isOccupied, type Lease } from '@pms/shared';
import { Link } from 'react-router';
import { formatDate, formatMoney, formatNames } from '@/lib/format';
import { LeaseBadge } from './lease-badge';
import { useLeases } from './use-leases';

/** The lease a unit is under now, and the one that starts after it. */
export function findUnitLeases(unitId: string, all: Lease[]) {
  const leases = all.filter((lease) => lease.unitId === unitId && !lease.archivedAt);
  return {
    current: leases.find((lease) => isOccupied(lease.status)),
    // Leases are newest first, so the last upcoming one is the next to start.
    next: leases.findLast((lease) => lease.status === 'upcoming'),
  };
}

export const NextLease = ({ lease }: { lease: Lease }) => (
  <>
    <Link to={`/leases/${lease.id}`} className="text-link">
      Next lease
    </Link>{' '}
    starts {formatDate(lease.startDate)}
  </>
);

/** Who is in a home now, for how much and until when, plus who comes next. */
export function UnitOccupancy({ unitId }: { unitId: string }) {
  const { data } = useLeases();
  if (!data) return null;
  const { current, next } = findUnitLeases(unitId, data);
  return (
    <div className="surface flex items-start justify-between gap-4 p-4 md:px-5">
      <div className="grid gap-0.5">
        {current ? (
          <>
            <Link to={`/leases/${current.id}`} className="text-link justify-self-start font-medium">
              {formatNames(current.tenants)}
            </Link>
            <p className="text-muted-foreground">
              {formatMoney(current.rentCents)} a month,{' '}
              {current.endDate
                ? `${current.status === 'past_end' ? 'ended' : 'until'} ${formatDate(current.lastDay ?? current.endDate)}`
                : 'month to month'}
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">Vacant</p>
            {!next && (
              <p className="text-muted-foreground">
                Add a lease from the Leases tab when someone moves in.
              </p>
            )}
          </>
        )}
        {next && (
          <p className="text-muted-foreground">
            <NextLease lease={next} />
          </p>
        )}
      </div>
      {current && <LeaseBadge status={current.status} />}
    </div>
  );
}
