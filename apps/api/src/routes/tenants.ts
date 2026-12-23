import { tenantInputSchema } from '@pms/shared';
import { Router } from 'express';
import { requireNoOpenLease } from '../lib/leases';
import { idParam, orNotFound, replaceFields } from '../lib/records';
import { requireRole } from '../middleware/auth';
import { TenantModel, toTenant } from '../models/tenant';

export const tenantsRouter = Router();
const canEdit = requireRole('manager');

tenantsRouter.get('/', async (_req, res) => {
  const tenants = await TenantModel.find().sort({ name: 1 }).collation({ locale: 'en' });
  res.json(tenants.map(toTenant));
});

tenantsRouter.post('/', canEdit, async (req, res) => {
  const tenant = await TenantModel.create(tenantInputSchema.parse(req.body));
  res.status(201).json(toTenant(tenant));
});

tenantsRouter.put('/:id', canEdit, async (req, res) => {
  const input = tenantInputSchema.parse(req.body);
  const tenant = orNotFound(await TenantModel.findById(idParam(req)), 'tenant');
  replaceFields(tenant, tenantInputSchema.shape, input);
  await tenant.save();
  res.json(toTenant(tenant));
});

tenantsRouter.post('/:id/archive', canEdit, async (req, res) => {
  const tenant = orNotFound(await TenantModel.findById(idParam(req)), 'tenant');
  await requireNoOpenLease(
    (lease) => lease.tenantIds.includes(tenant.id),
    'This tenant is on a current or upcoming lease. Record their move-out first.',
  );
  tenant.archivedAt ??= new Date();
  await tenant.save();
  res.json(toTenant(tenant));
});

tenantsRouter.post('/:id/restore', canEdit, async (req, res) => {
  const tenant = orNotFound(await TenantModel.findById(idParam(req)), 'tenant');
  tenant.archivedAt = undefined;
  await tenant.save();
  res.json(toTenant(tenant));
});
