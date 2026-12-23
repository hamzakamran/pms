import type { Property } from '@pms/shared';
import { Link } from 'react-router';
import { formatCity, formatStreet, plural } from '@/lib/format';

/** Stacked cards on phones, aligned columns on desktop. */
export function PropertyList({ properties }: { properties: Property[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {properties.map((property) => (
        <li key={property.id}>
          <Link
            to={`/properties/${property.id}`}
            className="grid gap-1 p-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[2fr_1fr_9rem] md:items-center md:gap-6"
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
              {property.type === 'single_family'
                ? 'Single-family'
                : plural(property.unitCount, 'unit')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
