import { isOccupied, type Lease, type Property } from '@pms/shared';
import { Link } from 'react-router';
import { useLeases } from '@/features/leases/use-leases';
import { formatCity, formatDate, formatStreet } from '@/lib/format';

function describeOccupancy(property: Property, leases: Lease[]) {
  const current = leases.filter(
    (lease) => lease.propertyId === property.id && !lease.archivedAt && isOccupied(lease.status),
  );
  if (property.type === 'multi_unit') {
    const leased = new Set(current.map((lease) => lease.unitId)).size;
    return `${leased} of ${property.unitCount} units leased`;
  }
  const lease = current[0];
  if (!lease) return 'Vacant';
  if (lease.status === 'past_end') return 'Leased, past end date';
  return lease.lastDay ? `Leased until ${formatDate(lease.lastDay)}` : 'Leased month to month';
}

/** Stacked cards on phones, aligned columns on desktop. */
export function PropertyList({ properties }: { properties: Property[] }) {
  const { data: leases } = useLeases();
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {properties.map((property) => (
        <li key={property.id}>
          <Link
            to={`/properties/${property.id}`}
            className="grid gap-1 p-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[2fr_1fr_13rem] md:items-center md:gap-6"
          >
            <span className="min-w-0">
              <span className="block font-medium">{formatStreet(property.address)}</span>
              <span className="block text-sm text-muted-foreground">
                {property.nickname
                  ? `${property.nickname}, ${formatCity(property.address)}`
                  : formatCity(property.address)}
              </span>
            </span>
            <span className="text-sm md:text-base">{property.ownerName}</span>
            <span className="text-sm text-muted-foreground">
              {leases && describeOccupancy(property, leases)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
