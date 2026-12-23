import type { ApiErrorBody } from '@pms/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/http-error';

export const notFound: RequestHandler = () => {
  throw new HttpError(404, 'Not found');
};

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      // An issue without a path is about the whole request, so it becomes the main message.
      if (issue.path.length === 0) return new HttpError(400, issue.message);
      fields[issue.path.join('.')] ??= issue.message;
    }
    return new HttpError(400, 'Some fields need attention', fields);
  }
  // Errors from Express itself, such as malformed JSON, carry a 4xx status.
  if (error instanceof Error && 'status' in error) {
    const { status } = error;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return new HttpError(status, 'The request could not be read');
    }
  }
  console.error(error);
  return new HttpError(500, 'Something went wrong on the server');
}

// Express recognises error handlers by their four parameters.
export const handleErrors: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const { status, message, fields } = toHttpError(error);
  res.status(status).json({ error: { message, fields } } satisfies ApiErrorBody);
};
