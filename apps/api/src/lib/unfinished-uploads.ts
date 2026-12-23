import { DocumentModel } from '../models/document';
import { deleteFile } from './storage';

const DAY_MS = 86_400_000;

/** Removes uploads that were started over a day ago and never completed. */
export async function deleteUnfinishedUploads(): Promise<string> {
  const documents = await DocumentModel.find({
    uploadedAt: { $exists: false },
    createdAt: { $lt: new Date(Date.now() - DAY_MS) },
  });
  for (const document of documents) {
    await deleteFile(document.storageKey);
    await document.deleteOne();
  }
  return `Removed ${documents.length} unfinished uploads`;
}
