import { adjustmentInputSchema, ledgerEntryInputSchema, paymentInputSchema } from '@pms/shared';
import { type Request, Router } from 'express';
import { idParam, orNotFound, replaceFields } from '../lib/records';
import { requirePastDate } from '../lib/today';
import { requireRole } from '../middleware/auth';
import { LedgerEntryModel, toLedgerEntry } from '../models/ledger-entry';

/** Changes to existing entries. New ones are added through their lease. */
export const ledgerEntriesRouter = Router();
const canEdit = requireRole('manager');

const allFields = { ...paymentInputSchema.shape, ...adjustmentInputSchema.shape };

const findEntry = async (req: Request) =>
  orNotFound(await LedgerEntryModel.findById(idParam(req)), 'ledger entry');

ledgerEntriesRouter.put('/:id', canEdit, async (req, res) => {
  const input = ledgerEntryInputSchema.parse(req.body);
  requirePastDate(input.date);
  const entry = await findEntry(req);
  replaceFields(entry, allFields, input);
  await entry.save();
  res.json(toLedgerEntry(entry));
});

ledgerEntriesRouter.post('/:id/archive', canEdit, async (req, res) => {
  const entry = await findEntry(req);
  entry.archivedAt ??= new Date();
  await entry.save();
  res.json(toLedgerEntry(entry));
});

ledgerEntriesRouter.post('/:id/restore', canEdit, async (req, res) => {
  const entry = await findEntry(req);
  entry.archivedAt = undefined;
  await entry.save();
  res.json(toLedgerEntry(entry));
});
