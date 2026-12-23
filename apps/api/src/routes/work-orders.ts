import { type WorkOrderDetails, workOrderDetailsSchema, workOrderInputSchema } from '@pms/shared';
import { type Request, Router } from 'express';
import { HttpError } from '../lib/http-error';
import { requireActiveProperty } from '../lib/properties';
import { idParam, orNotFound, replaceFields } from '../lib/records';
import { requirePastDate } from '../lib/today';
import { loadWorkOrders } from '../lib/work-orders';
import { requireRole } from '../middleware/auth';
import { UnitModel } from '../models/unit';
import { WorkOrderModel } from '../models/work-order';

export const workOrdersRouter = Router();
const canEdit = requireRole('manager');

const findWorkOrder = async (req: Request) =>
  orNotFound(await WorkOrderModel.findById(idParam(req)), 'work order');

const reload = async (id: string) =>
  orNotFound((await loadWorkOrders({ _id: id }))[0], 'work order');

/** The rules the schema can't check alone. */
async function checkDetails<T extends WorkOrderDetails>(input: T, propertyId: string): Promise<T> {
  requirePastDate(input.reportedOn, 'reportedOn');
  const completedOn = input.status === 'completed' ? input.completedOn : undefined;
  requirePastDate(completedOn, 'completedOn');
  if (input.unitId && !(await UnitModel.exists({ _id: input.unitId, propertyId }))) {
    throw new HttpError(400, "This unit isn't part of the property", { unitId: 'Choose a unit' });
  }
  return { ...input, completedOn };
}

workOrdersRouter.get('/', async (_req, res) => {
  res.json(await loadWorkOrders());
});

workOrdersRouter.post('/', canEdit, async (req, res) => {
  const input = workOrderInputSchema.parse(req.body);
  await requireActiveProperty(input.propertyId);
  const order = await WorkOrderModel.create({
    ...(await checkDetails(input, input.propertyId)),
    source: 'admin',
    createdByName: res.locals.user.name,
  });
  res.status(201).json(await reload(order.id));
});

workOrdersRouter.put('/:id', canEdit, async (req, res) => {
  const input = workOrderDetailsSchema.parse(req.body);
  const order = await findWorkOrder(req);
  const details = await checkDetails(input, order.propertyId.toString());
  replaceFields(order, workOrderDetailsSchema.shape, details);
  await order.save();
  res.json(await reload(order.id));
});

workOrdersRouter.post('/:id/archive', canEdit, async (req, res) => {
  const order = await findWorkOrder(req);
  order.archivedAt ??= new Date();
  await order.save();
  res.json(await reload(order.id));
});

workOrdersRouter.post('/:id/restore', canEdit, async (req, res) => {
  const order = await findWorkOrder(req);
  order.archivedAt = undefined;
  await order.save();
  res.json(await reload(order.id));
});
