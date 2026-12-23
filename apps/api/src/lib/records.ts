import { idSchema } from '@pms/shared';
import type { Request } from 'express';
import type { Document } from 'mongoose';
import { HttpError } from './http-error';

/** Added to every record that is archived instead of deleted. */
export type Archivable = { archivedAt?: Date };

/** The `:id` in the route. */
export const idParam = (req: Request) => idSchema.parse(req.params.id);

export function orNotFound<T>(record: T, what: string): NonNullable<T> {
  if (record === null || record === undefined) {
    throw new HttpError(404, `This ${what} no longer exists`);
  }
  return record;
}

/** Overwrites every field in `shape`, so fields missing from the input are cleared. */
export function replaceFields(doc: Document, shape: object, input: object) {
  const values = new Map<string, unknown>(Object.entries(input));
  for (const key of Object.keys(shape)) doc.set(key, values.get(key));
}
