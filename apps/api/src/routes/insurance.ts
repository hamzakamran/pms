import { policyInputSchema, policyTermsSchema } from '@pms/shared';
import { type Request, Router } from 'express';
import { loadPolicies } from '../lib/insurance';
import { requireActiveProperty } from '../lib/properties';
import { idParam, orNotFound, replaceFields } from '../lib/records';
import { requireRole } from '../middleware/auth';
import { PolicyModel } from '../models/policy';

export const insuranceRouter = Router();
const canEdit = requireRole('manager');

const findPolicy = async (req: Request) =>
  orNotFound(await PolicyModel.findById(idParam(req)), 'policy');

/** A policy's status depends on the others, so it is read back with them. */
const reload = async (id: string) =>
  orNotFound(
    (await loadPolicies()).find((policy) => policy.id === id),
    'policy',
  );

insuranceRouter.get('/', async (_req, res) => {
  res.json(await loadPolicies());
});

insuranceRouter.post('/', canEdit, async (req, res) => {
  const input = policyInputSchema.parse(req.body);
  await requireActiveProperty(input.propertyId);
  const policy = await PolicyModel.create(input);
  res.status(201).json(await reload(policy.id));
});

insuranceRouter.put('/:id', canEdit, async (req, res) => {
  const input = policyTermsSchema.parse(req.body);
  const policy = await findPolicy(req);
  replaceFields(policy, policyTermsSchema.shape, input);
  await policy.save();
  res.json(await reload(policy.id));
});

insuranceRouter.post('/:id/archive', canEdit, async (req, res) => {
  const policy = await findPolicy(req);
  policy.archivedAt ??= new Date();
  await policy.save();
  res.json(await reload(policy.id));
});

insuranceRouter.post('/:id/restore', canEdit, async (req, res) => {
  const policy = await findPolicy(req);
  policy.archivedAt = undefined;
  await policy.save();
  res.json(await reload(policy.id));
});
