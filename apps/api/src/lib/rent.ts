import {
  buildAccount,
  isOccupied,
  type Lease,
  type LedgerEntry,
  RENT_STATUSES,
  type RentCollectionRow,
  type RentOverview,
  type RentRow,
  withDay,
} from '@pms/shared';
import { loadLeases, tenancyLeases } from './leases';
import { today } from './today';
import { LedgerEntryModel, toLedgerEntry } from '../models/ledger-entry';

/** Every tenancy's leases, oldest first, with its ledger entries. Leaves out archived records. */
async function loadTenancies(): Promise<{ tenancy: Lease[]; entries: LedgerEntry[] }[]> {
  const [leases, entryDocs] = await Promise.all([
    loadLeases(),
    LedgerEntryModel.find({ archivedAt: null }),
  ]);
  const entriesByTenancy = Map.groupBy(entryDocs.map(toLedgerEntry), (entry) => entry.tenancyId);
  return [...new Set(leases.map((lease) => lease.tenancyId))].map((tenancyId) => ({
    tenancy: tenancyLeases(leases, tenancyId),
    entries: entriesByTenancy.get(tenancyId) ?? [],
  }));
}

/** One row per tenancy that is living there now or has money outstanding, most urgent first. */
export async function loadRentOverview(): Promise<RentOverview> {
  const tenancies = await loadTenancies();
  const now = today();
  const rows: RentRow[] = [];
  let receivedThisMonthCents = 0;

  for (const { tenancy, entries } of tenancies) {
    const lease = tenancy.findLast(({ startDate }) => startDate <= now) ?? tenancy[0];
    if (!lease) continue;
    for (const { type, date, amountCents } of entries) {
      if (type === 'payment' && date.slice(0, 7) === now.slice(0, 7)) {
        receivedThisMonthCents += amountCents;
      }
    }
    const { balanceCents, lateCents, status, nextRent } = buildAccount(tenancy, entries, now);
    if (isOccupied(lease.status) || balanceCents !== 0) {
      rows.push({ lease, balanceCents, lateCents, status, nextRent });
    }
  }
  rows.sort(
    (a, b) =>
      RENT_STATUSES.indexOf(a.status) - RENT_STATUSES.indexOf(b.status) ||
      b.balanceCents - a.balanceCents ||
      a.lease.address.line1.localeCompare(b.lease.address.line1, 'en', { numeric: true }),
  );
  return { receivedThisMonthCents, rows };
}

/** Rent due so far, by month and property, since the start of last year. Leaves out other charges. */
export async function loadRentCollection(): Promise<RentCollectionRow[]> {
  const tenancies = await loadTenancies();
  const now = today();
  const from = `${Number(now.slice(0, 4)) - 1}-01-01`;
  const rows = new Map<string, RentCollectionRow>();

  for (const { tenancy, entries } of tenancies) {
    const propertyId = tenancy[0]?.propertyId;
    if (!propertyId) continue;
    for (const line of buildAccount(tenancy, entries, now).lines) {
      if (line.kind !== 'rent' || line.date < from) continue;
      const month = withDay(line.date, 1);
      const key = `${month} ${propertyId}`;
      const row = rows.get(key) ?? { month, propertyId, paidCents: 0, dueCents: 0, lateCents: 0 };
      const paidCents = line.paidCents ?? 0;
      row.paidCents += paidCents;
      row[line.status === 'late' ? 'lateCents' : 'dueCents'] += line.amountCents - paidCents;
      rows.set(key, row);
    }
  }
  return [...rows.values()].sort((a, b) => a.month.localeCompare(b.month));
}
