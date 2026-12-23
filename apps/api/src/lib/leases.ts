import {
  addDays,
  buildAccount,
  isOpen,
  type Lease,
  type LeaseDetail,
  type LeaseStatus,
} from '@pms/shared';
import mongoose, { type ClientSession, type Types } from 'mongoose';
import { type LeaseDoc, LeaseModel, toLease } from '../models/lease';
import { LedgerEntryModel, toLedgerEntry } from '../models/ledger-entry';
import { PropertyModel } from '../models/property';
import { TenantModel } from '../models/tenant';
import { UnitModel } from '../models/unit';
import { HttpError } from './http-error';
import { orNotFound } from './records';
import { today } from './today';

type Id = string | Types.ObjectId;

const byStart = (a: { startDate: string }, b: { startDate: string }) =>
  a.startDate.localeCompare(b.startDate);

/** The next lease of the same tenancy. `leases` must be active ones, oldest first. */
const findRenewal = (lease: LeaseDoc, leases: LeaseDoc[]) =>
  leases.find(
    (other) => other.tenancyId.equals(lease.tenancyId) && other.startDate > lease.startDate,
  );

/** When and how a lease ends, given the other active leases on its unit, oldest first. */
function describeTiming(
  lease: LeaseDoc,
  onUnit: LeaseDoc[],
  now: string,
): Pick<Lease, 'lastDay' | 'renewedFrom' | 'status'> {
  const renewedFrom = findRenewal(lease, onUnit)?.startDate ?? null;
  const { endDate, moveOut } = lease;

  let lastDay: string | null = null;
  if (moveOut) lastDay = moveOut.moveOutDate;
  else if (renewedFrom) lastDay = addDays(renewedFrom, -1);
  else if (endDate) {
    // Tenants who stay past the end date still owe rent, until someone else's lease begins.
    const replaced = onUnit.some((other) => other.startDate > endDate && other.startDate <= now);
    if (endDate >= now || replaced) lastDay = endDate;
  }

  let status: LeaseStatus = 'active';
  if (moveOut) status = 'ended';
  else if (lease.startDate > now) status = 'upcoming';
  else if (lastDay && lastDay < now) status = renewedFrom ? 'renewed' : 'ended';
  else if (!lastDay && endDate) status = 'past_end';
  return { lastDay, renewedFrom, status };
}

/** Every lease, or every lease of one unit, newest first. Includes archived ones. */
export async function loadLeases(unitId?: Id): Promise<Lease[]> {
  const leases = await LeaseModel.find(unitId ? { unitId } : {});
  const [units, tenants] = await Promise.all([
    UnitModel.find({ _id: { $in: leases.map((lease) => lease.unitId) } }),
    TenantModel.find({ _id: { $in: leases.flatMap((lease) => lease.tenantIds) } }).select('name'),
  ]);
  const properties = await PropertyModel.find({
    _id: { $in: units.map((unit) => unit.propertyId) },
  });
  const unitById = new Map(units.map((unit) => [unit._id.toString(), unit]));
  const propertyById = new Map(properties.map((property) => [property._id.toString(), property]));
  const nameByTenant = new Map(tenants.map((tenant) => [tenant._id.toString(), tenant.name]));
  const activeByUnit = Map.groupBy(
    leases.filter((lease) => !lease.archivedAt).sort(byStart),
    (lease) => lease.unitId.toString(),
  );
  const now = today();

  return leases
    .map((lease) => {
      const unit = orNotFound(unitById.get(lease.unitId.toString()), 'unit');
      const property = orNotFound(propertyById.get(unit.propertyId.toString()), 'property');
      const { line1, line2, city, state, zip } = property.address;
      return toLease(lease, {
        unitLabel: property.type === 'multi_unit' ? unit.label : null,
        propertyId: property._id.toString(),
        address: { line1, line2, city, state, zip },
        tenants: lease.tenantIds.map((id) => ({
          id: id.toString(),
          name: nameByTenant.get(id.toString()) ?? 'Unknown tenant',
        })),
        ...describeTiming(lease, activeByUnit.get(lease.unitId.toString()) ?? [], now),
      });
    })
    .sort((a, b) => byStart(b, a));
}

/** The active leases of one tenancy, oldest first. */
export const tenancyLeases = (leases: Lease[], tenancyId: string) =>
  leases.filter((lease) => lease.tenancyId === tenancyId && !lease.archivedAt).sort(byStart);

export async function loadLeaseDetail(id: Id): Promise<LeaseDetail> {
  const { unitId, tenancyId } = orNotFound(await LeaseModel.findById(id), 'lease');
  const [leases, entryDocs] = await Promise.all([
    loadLeases(unitId),
    LedgerEntryModel.find({ tenancyId }).sort({ date: -1, _id: -1 }),
  ]);
  const lease = orNotFound(
    leases.find((candidate) => candidate.id === id.toString()),
    'lease',
  );
  const tenancy = tenancyLeases(leases, lease.tenancyId);
  const entries = entryDocs.map(toLedgerEntry);
  return { ...lease, tenancy, entries, account: buildAccount(tenancy, entries, today()) };
}

export async function requireNoOpenLease(matches: (lease: Lease) => boolean, message: string) {
  const leases = await loadLeases();
  if (leases.some((lease) => !lease.archivedAt && isOpen(lease.status) && matches(lease))) {
    throw new HttpError(409, message);
  }
}

const readableDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });

/** Throws if any two tenancies would have the unit at the same time. */
async function requireNoOverlap(unitId: Id, session: ClientSession) {
  const leases = await LeaseModel.find({ unitId, archivedAt: null })
    .sort({ startDate: 1 })
    .session(session);
  const spans = leases.map((lease) => {
    const renewal = findRenewal(lease, leases);
    const end =
      lease.moveOut?.moveOutDate ?? (renewal ? addDays(renewal.startDate, -1) : lease.endDate);
    return { tenancyId: lease.tenancyId, start: lease.startDate, end };
  });
  for (const [index, first] of spans.entries()) {
    const clash = spans
      .slice(index + 1)
      .find(
        (second) =>
          !second.tenancyId.equals(first.tenancyId) && (!first.end || second.start <= first.end),
      );
    if (clash) {
      const until = first.end ? `until ${readableDate(first.end)}` : 'with no end date';
      throw new HttpError(
        409,
        `Two leases would overlap on this unit: one runs from ${readableDate(first.start)} ${until}, the other starts ${readableDate(clash.start)}. Change the dates, or record the earlier tenant's move-out first.`,
      );
    }
  }
}

/**
 * Every change to a unit's leases goes through here. Writing to the unit first makes simultaneous
 * changes wait for each other, so the overlap check can't be bypassed.
 */
export async function changeLeases(
  unitId: Id,
  change: (session: ClientSession) => Promise<unknown>,
) {
  await mongoose.connection.transaction(async (session) => {
    await UnitModel.updateOne({ _id: unitId }, { $set: { updatedAt: new Date() } }, { session });
    await change(session);
    await requireNoOverlap(unitId, session);
  });
}
