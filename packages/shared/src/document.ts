import { z } from 'zod';
import { idSchema, nameSchema, type StoredRecord } from './common';

export const DOCUMENT_CATEGORIES = [
  'lease',
  'insurance',
  'receipt',
  'deed_closing',
  'tax',
  'inspection',
  'photo',
  'other',
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  lease: 'Leases',
  insurance: 'Insurance',
  receipt: 'Receipts',
  deed_closing: 'Deed and closing',
  tax: 'Taxes',
  inspection: 'Inspections',
  photo: 'Photos',
  other: 'Other',
};

/** Files people may upload. Formats that can run scripts, such as HTML and SVG, stay out. */
const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  txt: 'text/plain',
};
export const ACCEPTED_EXTENSIONS = Object.keys(FILE_TYPES).map((extension) => `.${extension}`);

export function contentTypeFor(fileName: string): string | undefined {
  const extension = /\.([a-z]+)$/i.exec(fileName)?.[1]?.toLowerCase();
  return extension && Object.hasOwn(FILE_TYPES, extension) ? FILE_TYPES[extension] : undefined;
}

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export const documentInputSchema = z.object({
  name: nameSchema,
  category: z.enum(DOCUMENT_CATEGORIES),
});
export type DocumentInput = z.infer<typeof documentInputSchema>;

export const startUploadSchema = documentInputSchema.extend({
  propertyId: idSchema,
  /** Set for receipts and photos added to a work order. */
  workOrderId: idSchema.optional(),
  fileName: nameSchema.refine((name) => contentTypeFor(name) !== undefined, {
    message: "This type of file isn't supported",
  }),
  sizeBytes: z
    .number()
    .int()
    .positive('This file is empty')
    .max(MAX_FILE_BYTES, 'Files can be up to 25 MB'),
});
export type StartUploadInput = z.infer<typeof startUploadSchema>;

/** Where the browser sends the file, directly to storage. */
export type UploadTarget = { documentId: string; url: string; contentType: string };

export type PropertyDocument = DocumentInput &
  StoredRecord & {
    propertyId: string;
    workOrderId?: string;
    fileName: string;
    sizeBytes: number;
    uploadedByName: string;
    uploadedAt: string;
  };
