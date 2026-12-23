import { isOccupied, type Lease, type Property } from '@pms/shared';

export type Occupancy = { total: number; leased: number; upcoming: number };

/** How many of a property's units are lived in now, and how many empty ones have a lease coming. */
export function findOccupancy({ id, unitCount }: Property, leases: Lease[]): Occupancy {
  const current = leases.filter((lease) => lease.propertyId === id && !lease.archivedAt);
  const leased = new Set(
    current.filter(({ status }) => isOccupied(status)).map(({ unitId }) => unitId),
  );
  const upcoming = new Set(
    current
      .filter(({ status, unitId }) => status === 'upcoming' && !leased.has(unitId))
      .map(({ unitId }) => unitId),
  );
  return { total: unitCount, leased: leased.size, upcoming: upcoming.size };
}

export const addOccupancy = (all: Occupancy[]): Occupancy =>
  all.reduce(
    (sum, { total, leased, upcoming }) => ({
      total: sum.total + total,
      leased: sum.leased + leased,
      upcoming: sum.upcoming + upcoming,
    }),
    { total: 0, leased: 0, upcoming: 0 },
  );
