import { Link } from 'react-router';
import { Section } from '@/components/details';
import { useLeases } from '@/features/leases/use-leases';
import { Elevation } from '@/features/properties/elevation';
import { findOccupancy } from '@/features/properties/occupancy';
import { useProperties } from '@/features/properties/use-properties';
import { formatStreet } from '@/lib/format';

/** Properties with empty units, most first. Shows nothing while everything is leased. */
export function VacancyList() {
  const { data: properties } = useProperties();
  const { data: leases } = useLeases();
  if (!properties || !leases) return null;
  const vacancies = properties
    .filter((property) => !property.archivedAt)
    .map((property) => {
      const occupancy = findOccupancy(property, leases);
      return { property, occupancy, vacant: occupancy.total - occupancy.leased };
    })
    .filter(({ vacant }) => vacant > 0)
    .sort((a, b) => b.vacant - a.vacant);
  if (vacancies.length === 0) return null;

  return (
    <Section title="Vacancies">
      <ul className="surface divide-y">
        {vacancies.map(({ property, occupancy, vacant }) => (
          <li key={property.id}>
            <Link
              to={`/properties/${property.id}`}
              className="focus-ring grid gap-1.5 px-4 py-2.5 transition-colors duration-120 hover:bg-background focus-visible:-outline-offset-2"
            >
              <span className="flex justify-between gap-3">
                <span className="min-w-0 font-medium">{formatStreet(property.address)}</span>
                <span className="type-meta shrink-0 text-muted-foreground">
                  {property.type === 'single_family'
                    ? 'Vacant'
                    : `${vacant} of ${occupancy.total} vacant`}
                  {occupancy.upcoming > 0 && `, ${occupancy.upcoming} with a lease coming`}
                </span>
              </span>
              <Elevation occupancy={occupancy} />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
