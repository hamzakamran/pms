import {
  buildAccount,
  isOccupied,
  RENT_STATUSES,
  type RentOverview,
  type RentRow,
} from '@pms/shared';
import { Router } from 'express';
import { loadLeases, tenancyLeases } from '../lib/leases';
import { today } from '../lib/today';
import { LedgerEntryModel, toLedgerEntry } from '../models/ledger-entry';

export const rentRouter = Router();

/** One row per tenancy that is living there now or has money outstanding, most urgent first. */
rentRouter.get('/', async (_req, res) => {
  const [leases, entryDocs] = await Promise.all([
    loadLeases(),
    LedgerEntryModel.find({ archivedAt: null }),
  ]);
  const now = today();
  const entries = entryDocs.map(toLedgerEntry);
  const entriesByTenancy = Map.groupBy(entries, (entry) => entry.tenancyId);
  const rows: RentRow[] = [];
  let receivedThisMonthCents = 0;

  for (const tenancyId of new Set(leases.map((lease) => lease.tenancyId))) {
    const tenancy = tenancyLeases(leases, tenancyId);
    const lease = tenancy.findLast(({ startDate }) => startDate <= now) ?? tenancy[0];
    if (!lease) continue;
    const tenancyEntries = entriesByTenancy.get(tenancyId) ?? [];
    for (const { type, date, amountCents } of tenancyEntries) {
      if (type === 'payment' && date.slice(0, 7) === now.slice(0, 7)) {
        receivedThisMonthCents += amountCents;
      }
    }
    const { balanceCents, lateCents, status, nextRent } = buildAccount(
      tenancy,
      tenancyEntries,
      now,
    );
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
  res.json({ receivedThisMonthCents, rows } satisfies RentOverview);
});
