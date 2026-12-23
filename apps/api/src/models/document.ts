import { DOCUMENT_CATEGORIES, type DocumentInput, type PropertyDocument } from '@pms/shared';
import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import type { Archivable } from '../lib/records';

type DocumentRecord = DocumentInput & {
  propertyId: Types.ObjectId;
  workOrderId?: Types.ObjectId;
  storageKey: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedByName: string;
  /** Missing until the file has arrived in storage. Such records are never shown. */
  uploadedAt?: Date;
} & Archivable;

const documentSchema = new Schema<DocumentRecord>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    workOrderId: { type: Schema.Types.ObjectId, ref: 'WorkOrder' },
    name: { type: String, required: true },
    category: { type: String, enum: DOCUMENT_CATEGORIES, required: true },
    storageKey: { type: String, required: true, unique: true },
    fileName: { type: String, required: true },
    contentType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    uploadedByName: { type: String, required: true },
    uploadedAt: Date,
    archivedAt: Date,
  },
  { timestamps: true },
);

export const DocumentModel = model('Document', documentSchema);

export const toDocument = (doc: HydratedDocument<DocumentRecord>): PropertyDocument => ({
  id: doc._id.toString(),
  propertyId: doc.propertyId.toString(),
  workOrderId: doc.workOrderId?.toString(),
  name: doc.name,
  category: doc.category,
  fileName: doc.fileName,
  sizeBytes: doc.sizeBytes,
  uploadedByName: doc.uploadedByName,
  uploadedAt: (doc.uploadedAt ?? doc._id.getTimestamp()).toISOString(),
  archivedAt: doc.archivedAt?.toISOString() ?? null,
});
