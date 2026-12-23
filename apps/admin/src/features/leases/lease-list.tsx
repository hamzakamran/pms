import type { Lease } from '@pms/shared';
import { Link } from 'react-router';
import { formatHome, formatLeaseDates, formatMoney, formatNames } from '@/lib/format';
import { LeaseBadge } from './lease-badge';

type Props = {
  leases: Lease[];
  /** What tells the leases apart on this screen. */
  by: 'home' | 'tenants';
};

function heading(lease: Lease, by: Props['by']) {
  if (by === 'home') return formatHome(lease);
  const names = formatNames(lease.tenants);
  return lease.unitLabel ? `${lease.unitLabel}: ${names}` : names;
}

export function LeaseList({ leases, by }: Props) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {leases.map((lease) => (
        <li key={lease.id}>
          <Link
            to={`/leases/${lease.id}`}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 p-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[2fr_1fr_8rem] md:gap-6"
          >
            <span className="min-w-0">
              <span className="block font-medium">{heading(lease, by)}</span>
              <span className="block text-sm text-muted-foreground">{formatLeaseDates(lease)}</span>
            </span>
            <span className="order-last text-sm md:order-none md:text-base">
              {formatMoney(lease.rentCents)} a month
            </span>
            <LeaseBadge status={lease.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
