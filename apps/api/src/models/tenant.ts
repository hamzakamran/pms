import type { Tenant, TenantInput } from '@pms/shared';
import { type HydratedDocument, model, Schema } from 'mongoose';
import type { Archivable } from '../lib/records';

type TenantRecord = TenantInput & Archivable;

const tenantSchema = new Schema<TenantRecord>(
  {
    name: { type: String, required: true },
    email: String,
    phone: String,
    notes: String,
    archivedAt: Date,
  },
  { timestamps: true },
);

export const TenantModel = model('Tenant', tenantSchema);

export const toTenant = (doc: HydratedDocument<TenantRecord>): Tenant => ({
  id: doc._id.toString(),
  name: doc.name,
  email: doc.email,
  phone: doc.phone,
  notes: doc.notes,
  archivedAt: doc.archivedAt?.toISOString() ?? null,
});
