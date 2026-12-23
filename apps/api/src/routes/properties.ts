import {
  createPropertySchema,
  idSchema,
  type PropertyDetail,
  propertyInputSchema,
  unitInputSchema,
} from '@pms/shared';
import { type Request, Router } from 'express';
import mongoose, { type Types } from 'mongoose';
import { HttpError } from '../lib/http-error';
import { requireNoOpenLease } from '../lib/leases';
import { idParam, orNotFound, replaceFields } from '../lib/records';
import { requireRole } from '../middleware/auth';
import { DocumentModel, toDocument } from '../models/document';
import { OwnerModel } from '../models/owner';
import { PropertyModel, toProperty } from '../models/property';
import { toUnit, UnitModel } from '../models/unit';

export const propertiesRouter = Router();
const canEdit = requireRole('manager');

const findProperty = async (req: Request) =>
  orNotFound(await PropertyModel.findById(idParam(req)), 'property');

const findUnit = async (req: Request) =>
  orNotFound(
    await UnitModel.findOne({ _id: idSchema.parse(req.params.unitId), propertyId: idParam(req) }),
    'unit',
  );

const countUnits = (propertyId: Types.ObjectId) =>
  UnitModel.countDocuments({ propertyId, archivedAt: null });

async function requireActiveOwner(ownerId: string | Types.ObjectId) {
  if (!(await OwnerModel.exists({ _id: ownerId, archivedAt: null }))) {
    throw new HttpError(400, 'This owner is archived or no longer exists', {
      ownerId: 'Choose an active owner',
    });
  }
}

async function loadDetail(id: string | Types.ObjectId): Promise<PropertyDetail> {
  const property = orNotFound(await PropertyModel.findById(id), 'property');
  const [owner, units] = await Promise.all([
    OwnerModel.findById(property.ownerId),
    UnitModel.find({ propertyId: property._id })
      .sort({ label: 1 })
      .collation({ locale: 'en', numericOrdering: true }),
  ]);
  return {
    ...toProperty(property, {
      ownerName: owner?.name ?? 'Unknown owner',
      unitCount: units.filter((unit) => !unit.archivedAt).length,
    }),
    units: units.map(toUnit),
  };
}

propertiesRouter.get('/', async (_req, res) => {
  const [properties, owners, counts] = await Promise.all([
    PropertyModel.find()
      .sort({ 'address.line1': 1 })
      .collation({ locale: 'en', numericOrdering: true }),
    OwnerModel.find().select('name'),
    UnitModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { archivedAt: null } },
      { $group: { _id: '$propertyId', count: { $sum: 1 } } },
    ]),
  ]);
  const nameByOwner = new Map(owners.map((owner) => [owner.id as string, owner.name]));
  const countByProperty = new Map(counts.map(({ _id, count }) => [_id.toString(), count]));
  res.json(
    properties.map((property) =>
      toProperty(property, {
        ownerName: nameByOwner.get(property.ownerId.toString()) ?? 'Unknown owner',
        unitCount: countByProperty.get(property.id) ?? 0,
      }),
    ),
  );
});

propertiesRouter.get('/:id', async (req, res) => {
  res.json(await loadDetail(idParam(req)));
});

propertiesRouter.post('/', canEdit, async (req, res) => {
  const { units, ...input } = createPropertySchema.parse(req.body);
  await requireActiveOwner(input.ownerId);
  const property = new PropertyModel(input);
  // Together, so a property can never exist without a unit.
  await mongoose.connection.transaction(async (session) => {
    await property.save({ session });
    await UnitModel.insertMany(
      units.map((unit) => ({ ...unit, propertyId: property._id })),
      { session },
    );
  });
  res.status(201).json(await loadDetail(property._id));
});

propertiesRouter.put('/:id', canEdit, async (req, res) => {
  const input = propertyInputSchema.parse(req.body);
  const property = await findProperty(req);
  if (!property.ownerId.equals(input.ownerId)) await requireActiveOwner(input.ownerId);
  if (input.type === 'single_family' && (await countUnits(property._id)) > 1) {
    throw new HttpError(400, 'Archive the extra units before making this a single-family home', {
      type: 'This property has more than one unit',
    });
  }
  replaceFields(property, propertyInputSchema.shape, input);
  await property.save();
  res.json(await loadDetail(property._id));
});

propertiesRouter.post('/:id/archive', canEdit, async (req, res) => {
  const property = await findProperty(req);
  await requireNoOpenLease(
    (lease) => lease.propertyId === property.id,
    'This property has a current or upcoming lease. Record the move-out first.',
  );
  property.archivedAt ??= new Date();
  await property.save();
  res.json(await loadDetail(property._id));
});

propertiesRouter.post('/:id/restore', canEdit, async (req, res) => {
  const property = await findProperty(req);
  if (!(await OwnerModel.exists({ _id: property.ownerId, archivedAt: null }))) {
    throw new HttpError(409, "Restore this property's owner first");
  }
  property.archivedAt = undefined;
  await property.save();
  res.json(await loadDetail(property._id));
});

async function requireMultiUnit(req: Request) {
  const property = await findProperty(req);
  if (property.type !== 'multi_unit') {
    throw new HttpError(400, 'Change this property to multi-unit before adding units');
  }
  return property;
}

propertiesRouter.post('/:id/units', canEdit, async (req, res) => {
  const input = unitInputSchema.parse(req.body);
  const property = await requireMultiUnit(req);
  const unit = await UnitModel.create({ ...input, propertyId: property._id });
  res.status(201).json(toUnit(unit));
});

propertiesRouter.put('/:id/units/:unitId', canEdit, async (req, res) => {
  const input = unitInputSchema.parse(req.body);
  const unit = await findUnit(req);
  replaceFields(unit, unitInputSchema.shape, input);
  await unit.save();
  res.json(toUnit(unit));
});

propertiesRouter.post('/:id/units/:unitId/archive', canEdit, async (req, res) => {
  const unit = await findUnit(req);
  if (!unit.archivedAt && (await countUnits(unit.propertyId)) <= 1) {
    throw new HttpError(409, 'A property needs at least one unit');
  }
  await requireNoOpenLease(
    (lease) => lease.unitId === unit.id,
    'This unit has a current or upcoming lease. Record the move-out first.',
  );
  unit.archivedAt ??= new Date();
  await unit.save();
  res.json(toUnit(unit));
});

propertiesRouter.post('/:id/units/:unitId/restore', canEdit, async (req, res) => {
  await requireMultiUnit(req);
  const unit = await findUnit(req);
  unit.archivedAt = undefined;
  await unit.save();
  res.json(toUnit(unit));
});

propertiesRouter.get('/:id/documents', async (req, res) => {
  const documents = await DocumentModel.find({
    propertyId: idParam(req),
    uploadedAt: { $exists: true },
  }).sort({ uploadedAt: -1 });
  res.json(documents.map(toDocument));
});
