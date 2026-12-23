import type { RequestHandler } from 'express';
import { env } from '../env';
import { HttpError } from '../lib/http-error';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Cross-site request protection: only the portal itself may change data. */
export const requireSameOrigin: RequestHandler = (req, _res, next) => {
  if (!READ_METHODS.has(req.method) && req.get('origin') !== env.APP_ORIGIN) {
    throw new HttpError(403, 'Request refused: unexpected origin');
  }
  next();
};
