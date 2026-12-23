import {
  addDays,
  buildAccount,
  contentTypeFor,
  createPropertySchema,
  earliest,
  inviteUserSchema,
  leaseInputSchema,
  ledgerEntryInputSchema,
  moveOutInputSchema,
  ownerInputSchema,
  policyInputSchema,
  REMINDER_DAYS,
  startUploadSchema,
  tenantInputSchema,
  workOrderInputSchema,
} from '@pms/shared';
import mongoose, { type ClientSession, type Model } from 'mongoose';
import { env, isProduction } from '../env';
import { loadDeadlines } from '../lib/deadlines';
import { loadLeases, requireNoOverlap } from '../lib/leases';
import { loadRentOverview } from '../lib/rent';
import { createUploadUrl, deleteFile } from '../lib/storage';
import { today } from '../lib/today';
import { DocumentModel } from '../models/document';
import { LeaseModel } from '../models/lease';
import { LedgerEntryModel } from '../models/ledger-entry';
import { OwnerModel } from '../models/owner';
import { PolicyModel } from '../models/policy';
import { PropertyModel } from '../models/property';
import { ReminderModel } from '../models/reminder';
import { SessionModel } from '../models/session';
import { TenantModel } from '../models/tenant';
import { UnitModel } from '../models/unit';
import { UserModel } from '../models/user';
import { WorkOrderModel } from '../models/work-order';
import { buildData, type SeedLease } from './data';
import { SEED_IDS, SEED_REMINDER_IDS, seedId } from './ids';
import { writePdf } from './pdf';

const RECORDED_BY = 'Sample data';
const at = (date: string) => new Date(`${date}T17:00:00Z`);
const archivedAt = (archived?: boolean) => (archived ? new Date() : undefined);

/** Turns the sample data into records, checked by the same schemas as the API's requests. */
function buildRecords(now: string) {
  const data = buildData(now);

  const users = data.users.map(({ key, name, role, disabled = false, lastSignIn }) => ({
    ...inviteUserSchema.parse({ name, role, email: `${key}@example.com` }),
    _id: seedId('user', key),
    disabled,
    ...(lastSignIn && { googleId: `sample-${key}`, lastSignInAt: at(lastSignIn) }),
  }));
  const owners = data.owners.map(({ key, archived, ...owner }) => ({
    ...ownerInputSchema.parse(owner),
    _id: seedId('owner', key),
    archivedAt: archivedAt(archived),
  }));
  const tenants = data.tenants.map(({ key, archived, ...tenant }) => ({
    ...tenantInputSchema.parse(tenant),
    _id: seedId('tenant', key),
    archivedAt: archivedAt(archived),
  }));

  const units: object[] = [];
  const unitKeys = new Set<string>();
  const unitId = (key: string) => {
    if (!unitKeys.has(key)) throw new Error(`No sample unit is called ${key}`);
    return seedId('unit', key);
  };
  const properties = data.properties.map(({ key, archived, owner, ...property }) => {
    const { units: parsed, ...fields } = createPropertySchema.parse({
      ...property,
      ownerId: seedId('owner', owner),
    });
    const _id = seedId('property', key);
    parsed.forEach((unit, index) => {
      const unitKey = `${key}/${unit.label}`;
      unitKeys.add(unitKey);
      units.push({
        ...unit,
        _id: seedId('unit', unitKey),
        propertyId: _id,
        archivedAt: archivedAt(property.units[index]?.archived),
      });
    });
    return { ...fields, _id, archivedAt: archivedAt(archived) };
  });

  const leases = data.leases.map(
    ({ key, archived, unit, tenants: people, renews, moveOut, ...terms }) => ({
      ...leaseInputSchema.parse({
        ...terms,
        unitId: unitId(unit),
        tenantIds: people.map((person) => seedId('tenant', person)),
      }),
      _id: seedId('lease', key),
      tenancyId: seedId('lease', renews ?? key),
      moveOut: moveOut && moveOutInputSchema.parse(moveOut),
      archivedAt: archivedAt(archived),
    }),
  );

  const toEntry = (key: string, lease: string, input: unknown, archived?: boolean) => ({
    ...ledgerEntryInputSchema.parse(input),
    _id: seedId('entry', key),
    tenancyId: seedId('lease', lease),
    recordedByName: RECORDED_BY,
    archivedAt: archivedAt(archived),
  });
  const entries = [
    ...data.entries.map(({ key, lease, entry, archived }) => toEntry(key, lease, entry, archived)),
    ...data.payments.flatMap(({ lease, method, unpaid = 0, partCents }) => {
      const charges = rentLines(data.leases, lease, now);
      const paidInFull = charges.length - unpaid;
      return charges.flatMap(({ date, amountCents }, index) => {
        const paid =
          index < paidInFull ? amountCents : index === paidInFull ? partCents : undefined;
        if (!paid) return [];
        return toEntry(`${lease}-rent-${index}`, lease, {
          type: 'payment',
          date: earliest(addDays(date, index % 4), now),
          amountCents: paid,
          method,
          reference: method === 'check' ? `Check ${1001 + index}` : undefined,
        });
      });
    }),
  ];

  const policies = data.policies.map(({ key, archived, property, ...terms }) => ({
    ...policyInputSchema.parse({ ...terms, propertyId: seedId('property', property) }),
    _id: seedId('policy', key),
    archivedAt: archivedAt(archived),
  }));
  const workOrders = data.workOrders.map(
    ({ key, archived, property, unit, source = 'admin', ...details }) => ({
      ...workOrderInputSchema.parse({
        ...details,
        propertyId: seedId('property', property),
        unitId: unit && unitId(`${property}/${unit}`),
      }),
      _id: seedId('work-order', key),
      source,
      createdByName: RECORDED_BY,
      archivedAt: archivedAt(archived),
    }),
  );
  const files = data.documents.map(
    ({ key, archived, property, workOrder, uploadedOn, lines, ...details }) => {
      const _id = seedId('document', key);
      const body = details.fileName.endsWith('.pdf')
        ? writePdf(details.name, lines)
        : Buffer.from(`${lines.join('\n')}\n`);
      const input = startUploadSchema.parse({
        ...details,
        propertyId: seedId('property', property),
        workOrderId: workOrder && seedId('work-order', workOrder),
        sizeBytes: body.length,
      });
      const contentType = contentTypeFor(input.fileName) ?? '';
      const record = {
        ...input,
        _id,
        storageKey: `properties/${input.propertyId}/sample-${_id}`,
        contentType,
        uploadedByName: RECORDED_BY,
        uploadedAt: at(uploadedOn),
        archivedAt: archivedAt(archived),
      };
      return { record, body };
    },
  );

  // Marked as already sent, so the daily job never emails anyone about sample data.
  const deadlines = [
    ...leases.map(({ _id, endDate }) => ['lease', _id, endDate]),
    ...policies.map(({ _id, endDate }) => ['insurance', _id, endDate]),
    ...owners.map((owner) => [
      'filing',
      owner._id,
      owner.type === 'llc' ? owner.nextFilingDate : undefined,
    ]),
  ].filter(([, , date]) => date);
  const reminders = deadlines.flatMap((deadline) =>
    REMINDER_DAYS.map((days) => ({
      _id: [...deadline, days].join(':'),
      claimedAt: new Date(),
      sentAt: new Date(),
    })),
  );

  const documents = files.map(({ record }) => record);
  return {
    files,
    leases,
    /** In the order they are saved. */
    collections: [
      [UserModel, users],
      [OwnerModel, owners],
      [PropertyModel, properties],
      [UnitModel, units],
      [TenantModel, tenants],
      [LeaseModel, leases],
      [LedgerEntryModel, entries],
      [PolicyModel, policies],
      [WorkOrderModel, workOrders],
      [DocumentModel, documents],
      [ReminderModel, reminders],
    ] as unknown as [Model<object>, object[]][],
  };
}

/** The rent charged so far to a tenancy, oldest first. */
function rentLines(leases: SeedLease[], tenancy: string, now: string) {
  const terms = leases
    .filter((lease) => !lease.archived && (lease.renews ?? lease.key) === tenancy)
    .map((lease, index, all) => {
      const { moveOut = null, endDate } = lease;
      const renewal = all[index + 1];
      const lastDay =
        moveOut?.moveOutDate ??
        (renewal ? addDays(renewal.startDate, -1) : endDate && endDate >= now ? endDate : null);
      return { ...lease, id: lease.key, tenantIds: lease.tenants, moveOut, lastDay };
    });
  if (terms.length === 0) throw new Error(`No sample lease is called ${tenancy}`);
  return buildAccount(terms, [], now).lines.filter(({ kind }) => kind === 'rent');
}

async function deleteSampleRecords(session: ClientSession) {
  const models = [
    UserModel,
    OwnerModel,
    PropertyModel,
    UnitModel,
    TenantModel,
    LeaseModel,
    LedgerEntryModel,
    PolicyModel,
    WorkOrderModel,
    DocumentModel,
  ] as unknown as Model<object>[];
  for (const { collection } of models) await collection.deleteMany({ _id: SEED_IDS }, { session });
  await ReminderModel.deleteMany({ _id: SEED_REMINDER_IDS }, { session });
}

/** Records people added to sample ones, such as a payment on a sample lease. */
async function countAttachedRecords(session: ClientSession) {
  const links = [
    [PropertyModel, 'ownerId'],
    [UnitModel, 'propertyId'],
    [LeaseModel, 'unitId'],
    [LeaseModel, 'tenantIds'],
    [LedgerEntryModel, 'tenancyId'],
    [PolicyModel, 'propertyId'],
    [WorkOrderModel, 'propertyId'],
    [DocumentModel, 'propertyId'],
    [SessionModel, 'userId'],
  ] as unknown as [Model<object>, string][];
  let count = 0;
  for (const [{ collection }, field] of links) {
    count += await collection.countDocuments(
      { [field]: SEED_IDS, _id: { $not: SEED_IDS } },
      { session },
    );
  }
  return count;
}

const hasStorage = Boolean(
  env.R2_ENDPOINT && env.R2_BUCKET && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY,
);

async function seed() {
  const { collections, files, leases } = buildRecords(today());
  if (hasStorage) {
    await Promise.all(
      files.map(async ({ record: { storageKey, contentType }, body }) => {
        const url = await createUploadUrl(storageKey, contentType);
        const response = await fetch(url, {
          method: 'PUT',
          headers: { 'content-type': contentType },
          body: new Uint8Array(body),
        });
        if (!response.ok) throw new Error(`Uploading a sample file failed: ${response.status}`);
      }),
    );
  } else {
    console.log("File storage isn't set up, so sample documents are listed but won't open");
  }

  await mongoose.connection.transaction(async (session) => {
    await deleteSampleRecords(session);
    for (const [model, records] of collections) await model.insertMany(records, { session });
    for (const unitId of new Set(leases.map((lease) => lease.unitId))) {
      await requireNoOverlap(unitId, session);
    }
  });
  for (const [model, records] of collections) console.log(`${model.modelName}: ${records.length}`);

  // Loaded the way the portal does, which fails if any record is missing something it needs.
  const [allLeases, rent, deadlines] = await Promise.all([
    loadLeases(),
    loadRentOverview(),
    loadDeadlines(),
  ]);
  const tally = (values: string[]) =>
    [...Map.groupBy(values, (value) => value)]
      .map(([value, { length }]) => `${length} ${value}`)
      .join(', ');
  console.log('\nIn the portal, with your own records:');
  console.log(`Leases: ${tally(allLeases.map(({ status }) => status))}`);
  console.log(`Rent: ${tally(rent.rows.map(({ status }) => status))}`);
  console.log(`Deadlines: ${tally(deadlines.map(({ kind }) => kind))}`);
}

async function clear() {
  const documents = await DocumentModel.collection
    .find({ _id: SEED_IDS }, { projection: { storageKey: 1 } })
    .toArray();
  await mongoose.connection.transaction(async (session) => {
    const attached = await countAttachedRecords(session);
    if (attached > 0) {
      throw new Error(
        `${attached} of your own records are attached to sample ones and would break. Nothing was removed.`,
      );
    }
    await deleteSampleRecords(session);
  });
  if (hasStorage) await Promise.all(documents.map(({ storageKey }) => deleteFile(storageKey)));
  console.log('Removed the sample data');
}

const option = process.argv[2];
if (option && option !== '--clear') {
  console.error('Usage: pnpm seed [--clear]');
  process.exit(1);
}
await mongoose.connect(env.MONGODB_URI);
try {
  const database = mongoose.connection.db?.databaseName ?? '';
  if (isProduction || !/^(dev|test|local)/.test(database)) {
    throw new Error(
      `Sample data only goes into a database whose name starts with dev, test or local, not "${database}"`,
    );
  }
  await (option ? clear() : seed());
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
