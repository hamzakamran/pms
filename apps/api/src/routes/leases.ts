import {
  leaseInputSchema,
  type LeaseTerms,
  leaseTermsSchema,
  ledgerEntryInputSchema,
  moveOutInputSchema,
} from '@pms/shared';
import { type Request, Router } from 'express';
import type { ClientSession } from 'mongoose';
import { HttpError } from '../lib/http-error';
import { changeLeases, loadLeaseDetail, loadLeases } from '../lib/leases';
import { idParam, orNotFound, replaceFields } from '../lib/records';
import { requirePastDate, today } from '../lib/today';
import { requireRole } from '../middleware/auth';
import { type LeaseDoc, LeaseModel } from '../models/lease';
import { LedgerEntryModel, toLedgerEntry } from '../models/ledger-entry';
import { PropertyModel } from '../models/property';
import { TenantModel } from '../models/tenant';
import { UnitModel } from '../models/unit';

export const leasesRouter = Router();
const canEdit = requireRole('manager');

async function requireActiveTenants(tenantIds: string[], alreadyOnLease: string[] = []) {
  const added = tenantIds.filter((id) => !alreadyOnLease.includes(id));
  if (
    (await TenantModel.countDocuments({ _id: { $in: added }, archivedAt: null })) < added.length
  ) {
    throw new HttpError(400, 'A tenant is archived or no longer exists', {
      tenantIds: 'Choose active tenants',
    });
  }
}

type Change = {
  lease: LeaseDoc;
  /** The other active leases of the same tenancy, oldest first. */
  others: LeaseDoc[];
  session: ClientSession;
};

/** Loads the lease in the route, applies a change to it, and answers with the result. */
async function changeLease(req: Request, change: (context: Change) => Promise<unknown> | void) {
  const id = idParam(req);
  const { unitId } = orNotFound(await LeaseModel.findById(id), 'lease');
  await changeLeases(unitId, async (session) => {
    const lease = orNotFound(await LeaseModel.findById(id).session(session), 'lease');
    const others = await LeaseModel.find({
      _id: { $ne: lease._id },
      tenancyId: lease.tenancyId,
      archivedAt: null,
    })
      .sort({ startDate: 1 })
      .session(session);
    await change({ lease, others, session });
    await lease.save({ session });
  });
  return loadLeaseDetail(id);
}

function requireActive({ lease }: Change) {
  if (lease.archivedAt) throw new HttpError(409, 'Restore this lease first');
}

function requireLatest({ lease, others }: Change) {
  if (others.some((other) => other.startDate > lease.startDate)) {
    throw new HttpError(409, 'This lease was renewed. Make this change on the latest renewal.');
  }
}

leasesRouter.get('/', async (_req, res) => {
  res.json(await loadLeases());
});

leasesRouter.get('/:id', async (req, res) => {
  res.json(await loadLeaseDetail(idParam(req)));
});

leasesRouter.post('/', canEdit, async (req, res) => {
  const input = leaseInputSchema.parse(req.body);
  const unit = await UnitModel.findOne({ _id: input.unitId, archivedAt: null });
  if (!unit || !(await PropertyModel.exists({ _id: unit.propertyId, archivedAt: null }))) {
    throw new HttpError(400, 'This unit is archived or no longer exists', {
      unitId: 'Choose an active unit',
    });
  }
  await requireActiveTenants(input.tenantIds);
  const lease = new LeaseModel(input);
  lease.tenancyId = lease._id;
  await changeLeases(unit._id, (session) => lease.save({ session }));
  res.status(201).json(await loadLeaseDetail(lease._id));
});

leasesRouter.put('/:id', canEdit, async (req, res) => {
  const input = leaseTermsSchema.parse(req.body);
  const detail = await changeLease(req, async (context) => {
    requireActive(context);
    const { lease, others } = context;
    await requireActiveTenants(input.tenantIds, lease.tenantIds.map(String));
    // The dates decide the order of renewals, so an edit can't move a lease past its neighbours.
    const outOfOrder = others.some((other) =>
      other.startDate < lease.startDate
        ? input.startDate <= other.startDate
        : input.startDate >= other.startDate,
    );
    if (outOfOrder) {
      throw new HttpError(400, 'The start date is out of order', {
        startDate: 'This must stay between the leases before and after it',
      });
    }
    if (lease.moveOut) {
      if (input.startDate > lease.moveOut.moveOutDate) {
        throw new HttpError(400, 'The start date is after the move-out', {
          startDate: 'This must be on or before the move-out date',
        });
      }
      if (input.depositCents < lease.moveOut.depositReturnedCents) {
        throw new HttpError(400, 'The deposit is too low', {
          depositCents: 'This is less than the deposit already returned',
        });
      }
    }
    replaceFields(lease, leaseTermsSchema.shape, input);
  });
  res.json(detail);
});

function requireRenewable(context: Change, terms: LeaseTerms) {
  requireActive(context);
  requireLatest(context);
  const { lease } = context;
  if (lease.moveOut) throw new HttpError(409, 'These tenants have moved out. Add a new lease.');
  if (terms.startDate <= lease.startDate) {
    throw new HttpError(400, 'The renewal starts too early', {
      startDate: 'A renewal must start after the current lease does',
    });
  }
}

leasesRouter.post('/:id/renew', canEdit, async (req, res) => {
  const terms = leaseTermsSchema.parse(req.body);
  const renewal = new LeaseModel(terms);
  await changeLease(req, async (context) => {
    requireRenewable(context, terms);
    const { lease, session } = context;
    await requireActiveTenants(terms.tenantIds, lease.tenantIds.map(String));
    renewal.unitId = lease.unitId;
    renewal.tenancyId = lease.tenancyId;
    await renewal.save({ session });
  });
  res.status(201).json(await loadLeaseDetail(renewal._id));
});

/** Records a move-out, or corrects one, such as when the deposit is returned later. */
leasesRouter.put('/:id/move-out', canEdit, async (req, res) => {
  const input = moveOutInputSchema.parse(req.body);
  const detail = await changeLease(req, (context) => {
    requireActive(context);
    requireLatest(context);
    const { lease } = context;
    const fields: Record<string, string> = {};
    if (input.moveOutDate > today()) {
      fields.moveOutDate = 'Record the move-out once the tenants have left';
    } else if (input.moveOutDate < lease.startDate) {
      fields.moveOutDate = 'This is before the lease started. If it never began, archive it.';
    }
    if (input.rentThroughDate && input.rentThroughDate < lease.startDate) {
      fields.rentThroughDate = 'This is before the lease started';
    }
    if (input.depositReturnedCents > lease.depositCents) {
      fields.depositReturnedCents = 'This is more than the deposit on the lease';
    }
    if (Object.keys(fields).length > 0) {
      throw new HttpError(400, 'Some fields need attention', fields);
    }
    lease.moveOut = input;
  });
  res.json(detail);
});

leasesRouter.post('/:id/undo-move-out', canEdit, async (req, res) => {
  const detail = await changeLease(req, (context) => {
    requireActive(context);
    context.lease.moveOut = undefined;
  });
  res.json(detail);
});

leasesRouter.post('/:id/archive', canEdit, async (req, res) => {
  const detail = await changeLease(req, (context) => {
    requireLatest(context);
    context.lease.archivedAt ??= new Date();
  });
  res.json(detail);
});

leasesRouter.post('/:id/restore', canEdit, async (req, res) => {
  const detail = await changeLease(req, async ({ lease, others }) => {
    const unit = await UnitModel.findOne({ _id: lease.unitId, archivedAt: null });
    if (!unit || !(await PropertyModel.exists({ _id: unit.propertyId, archivedAt: null }))) {
      throw new HttpError(409, "Restore this lease's property and unit first");
    }
    const isRenewal = !lease.tenancyId.equals(lease._id);
    const previous = others.at(-1);
    if (isRenewal && (!previous || previous.moveOut || previous.startDate >= lease.startDate)) {
      throw new HttpError(409, 'The lease this renews has changed. Renew it again instead.');
    }
    lease.archivedAt = undefined;
  });
  res.json(detail);
});

leasesRouter.post('/:id/entries', canEdit, async (req, res) => {
  const input = ledgerEntryInputSchema.parse(req.body);
  requirePastDate(input.date);
  const lease = orNotFound(
    await LeaseModel.findOne({ _id: idParam(req), archivedAt: null }),
    'lease',
  );
  const entry = await LedgerEntryModel.create({
    ...input,
    tenancyId: lease.tenancyId,
    recordedByName: res.locals.user.name,
  });
  res.status(201).json(toLedgerEntry(entry));
});
