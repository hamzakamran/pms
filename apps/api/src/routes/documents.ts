import { randomUUID } from 'node:crypto';
import {
  contentTypeFor,
  documentInputSchema,
  MAX_FILE_BYTES,
  startUploadSchema,
  type UploadTarget,
} from '@pms/shared';
import { type Request, Router } from 'express';
import { HttpError } from '../lib/http-error';
import { idParam, orNotFound, replaceFields } from '../lib/records';
import { createOpenUrl, createUploadUrl, deleteFile, findFileSize } from '../lib/storage';
import { requireRole } from '../middleware/auth';
import { DocumentModel, toDocument } from '../models/document';
import { PropertyModel } from '../models/property';
import { WorkOrderModel } from '../models/work-order';

export const documentsRouter = Router();
const canEdit = requireRole('manager');

const findUploaded = async (req: Request) =>
  orNotFound(
    await DocumentModel.findOne({ _id: idParam(req), uploadedAt: { $exists: true } }),
    'document',
  );

/**
 * Uploading takes three steps: start here, send the file straight to storage, then call complete.
 * The file never passes through the API, which has short time limits on Heroku.
 */
documentsRouter.post('/', canEdit, async (req, res) => {
  const input = startUploadSchema.parse(req.body);
  const contentType = contentTypeFor(input.fileName);
  if (!contentType) throw new HttpError(400, "This type of file isn't supported");
  orNotFound(await PropertyModel.exists({ _id: input.propertyId }), 'property');
  if (input.workOrderId) {
    const { workOrderId, propertyId } = input;
    orNotFound(await WorkOrderModel.exists({ _id: workOrderId, propertyId }), 'work order');
  }

  const storageKey = `properties/${input.propertyId}/${randomUUID()}`;
  const url = await createUploadUrl(storageKey, contentType);
  const document = await DocumentModel.create({
    ...input,
    storageKey,
    contentType,
    uploadedByName: res.locals.user.name,
  });
  res.status(201).json({ documentId: document.id, url, contentType } satisfies UploadTarget);
});

documentsRouter.post('/:id/complete', canEdit, async (req, res) => {
  const document = orNotFound(await DocumentModel.findById(idParam(req)), 'document');
  if (!document.uploadedAt) {
    const sizeBytes = await findFileSize(document.storageKey);
    if (sizeBytes === null) throw new HttpError(409, "The file didn't arrive. Try again.");
    // The size sent at the start is only a claim, so the stored file is what counts.
    if (sizeBytes === 0 || sizeBytes > MAX_FILE_BYTES) {
      await deleteFile(document.storageKey);
      await document.deleteOne();
      throw new HttpError(400, 'Files must be between 1 byte and 25 MB');
    }
    document.sizeBytes = sizeBytes;
    document.uploadedAt = new Date();
    await document.save();
  }
  res.json(toDocument(document));
});

/** Opens the file through a link that expires after a few minutes. */
documentsRouter.get('/:id/file', async (req, res) => {
  const document = await findUploaded(req);
  const url = await createOpenUrl(document.storageKey, {
    fileName: document.fileName,
    contentType: document.contentType,
    download: req.query.download !== undefined,
  });
  res.set('Cache-Control', 'no-store').redirect(url);
});

documentsRouter.put('/:id', canEdit, async (req, res) => {
  const input = documentInputSchema.parse(req.body);
  const document = await findUploaded(req);
  replaceFields(document, documentInputSchema.shape, input);
  await document.save();
  res.json(toDocument(document));
});

documentsRouter.post('/:id/archive', canEdit, async (req, res) => {
  const document = await findUploaded(req);
  document.archivedAt ??= new Date();
  await document.save();
  res.json(toDocument(document));
});

documentsRouter.post('/:id/restore', canEdit, async (req, res) => {
  const document = await findUploaded(req);
  document.archivedAt = undefined;
  await document.save();
  res.json(toDocument(document));
});
