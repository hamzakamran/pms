import { llcSchema, ownerInputSchema } from '@pms/shared';
import { Router } from 'express';
import type { Types } from 'mongoose';
import { HttpError } from '../lib/http-error';
import { idParam, orNotFound, replaceFields } from '../lib/records';
import { requireRole } from '../middleware/auth';
import { OwnerModel, toOwner } from '../models/owner';
import { PropertyModel } from '../models/property';

export const ownersRouter = Router();
const canEdit = requireRole('manager');

const countProperties = (ownerId: Types.ObjectId) =>
  PropertyModel.countDocuments({ ownerId, archivedAt: null });

ownersRouter.get('/', async (_req, res) => {
  const [owners, counts] = await Promise.all([
    OwnerModel.find().sort({ name: 1 }).collation({ locale: 'en' }),
    PropertyModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { archivedAt: null } },
      { $group: { _id: '$ownerId', count: { $sum: 1 } } },
    ]),
  ]);
  const countByOwner = new Map(counts.map(({ _id, count }) => [_id.toString(), count]));
  res.json(owners.map((owner) => toOwner(owner, countByOwner.get(owner.id) ?? 0)));
});

ownersRouter.post('/', canEdit, async (req, res) => {
  const owner = await OwnerModel.create(ownerInputSchema.parse(req.body));
  res.status(201).json(toOwner(owner, 0));
});

ownersRouter.put('/:id', canEdit, async (req, res) => {
  const input = ownerInputSchema.parse(req.body);
  const owner = orNotFound(await OwnerModel.findById(idParam(req)), 'owner');
  // The LLC shape has every owner field, so switching to a person clears the LLC details.
  replaceFields(owner, llcSchema.shape, input);
  await owner.save();
  res.json(toOwner(owner, await countProperties(owner._id)));
});

ownersRouter.post('/:id/archive', canEdit, async (req, res) => {
  const owner = orNotFound(await OwnerModel.findById(idParam(req)), 'owner');
  if ((await countProperties(owner._id)) > 0) {
    throw new HttpError(
      409,
      'This owner still has properties. Archive them or change their owner first.',
    );
  }
  owner.archivedAt ??= new Date();
  await owner.save();
  res.json(toOwner(owner, 0));
});

ownersRouter.post('/:id/restore', canEdit, async (req, res) => {
  const owner = orNotFound(await OwnerModel.findById(idParam(req)), 'owner');
  owner.archivedAt = undefined;
  await owner.save();
  res.json(toOwner(owner, await countProperties(owner._id)));
});
