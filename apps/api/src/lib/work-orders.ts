import { WORK_ORDER_PRIORITIES, type WorkOrder } from '@pms/shared';
import { PropertyModel } from '../models/property';
import { UnitModel } from '../models/unit';
import { toWorkOrder, WorkOrderModel } from '../models/work-order';
import { orNotFound } from './records';

type Filter = { _id?: string; status?: { $in: WorkOrder['status'][] }; archivedAt?: null };

/** Newest first. Includes archived ones unless the filter leaves them out. */
export async function loadWorkOrders(filter: Filter = {}): Promise<WorkOrder[]> {
  const orders = await WorkOrderModel.find(filter).sort({ reportedOn: -1, _id: -1 });
  const [properties, units] = await Promise.all([
    PropertyModel.find({ _id: { $in: orders.map((order) => order.propertyId) } }),
    UnitModel.find({ _id: { $in: orders.flatMap((order) => order.unitId ?? []) } }),
  ]);
  const propertyById = new Map(properties.map((property) => [property._id.toString(), property]));
  const labelByUnit = new Map(units.map((unit) => [unit._id.toString(), unit.label]));
  return orders.map((order) => {
    const property = orNotFound(propertyById.get(order.propertyId.toString()), 'property');
    const { line1, line2, city, state, zip } = property.address;
    return toWorkOrder(order, {
      address: { line1, line2, city, state, zip },
      unitLabel: (order.unitId && labelByUnit.get(order.unitId.toString())) ?? null,
    });
  });
}

/** Unfinished work, most urgent first and then longest waiting. */
export async function loadUnfinishedWorkOrders() {
  const orders = await loadWorkOrders({
    status: { $in: ['open', 'in_progress'] },
    archivedAt: null,
  });
  return orders.sort(
    (a, b) =>
      WORK_ORDER_PRIORITIES.indexOf(a.priority) - WORK_ORDER_PRIORITIES.indexOf(b.priority) ||
      a.reportedOn.localeCompare(b.reportedOn),
  );
}
