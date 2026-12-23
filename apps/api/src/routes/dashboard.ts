import { type Dashboard, isOccupied } from '@pms/shared';
import { Router } from 'express';
import { loadDeadlines } from '../lib/deadlines';
import { loadLeases } from '../lib/leases';
import { loadRentOverview } from '../lib/rent';
import { loadUnfinishedWorkOrders } from '../lib/work-orders';
import { PropertyModel } from '../models/property';
import { UnitModel } from '../models/unit';

export const dashboardRouter = Router();

dashboardRouter.get('/', async (_req, res) => {
  const [leases, properties, rent, workOrders, deadlines] = await Promise.all([
    loadLeases(),
    PropertyModel.find({ archivedAt: null }).select('_id'),
    loadRentOverview(),
    loadUnfinishedWorkOrders(),
    loadDeadlines(),
  ]);
  const units = await UnitModel.find({
    archivedAt: null,
    propertyId: { $in: properties.map((property) => property._id) },
  }).select('_id');
  const occupied = new Set(
    leases
      .filter((lease) => !lease.archivedAt && isOccupied(lease.status))
      .map((lease) => lease.unitId),
  );
  const active = new Set(properties.map((property) => property._id.toString()));
  res.json({
    units: {
      total: units.length,
      occupied: units.filter((unit) => occupied.has(unit._id.toString())).length,
    },
    receivedThisMonthCents: rent.receivedThisMonthCents,
    lateRent: rent.rows.filter((row) => row.status === 'late'),
    workOrders: workOrders.filter((order) => active.has(order.propertyId)),
    deadlines,
  } satisfies Dashboard);
});
