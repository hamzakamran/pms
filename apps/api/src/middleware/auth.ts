import { hasRole, type Role } from '@pms/shared';
import type { RequestHandler } from 'express';
import { HttpError } from '../lib/http-error';
import { findSession, SESSION_COOKIE } from '../lib/session';
import { type UserDoc, UserModel } from '../models/user';

declare module 'express-serve-static-core' {
  interface Locals {
    /** Set by requireUser on every route mounted after it. */
    user: UserDoc;
  }
}

export const requireUser: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies[SESSION_COOKIE];
  const session = typeof token === 'string' ? await findSession(token) : null;
  // Loaded on every request so role changes and disabling take effect immediately.
  const user = session && (await UserModel.findById(session.userId));
  if (!user || user.disabled) throw new HttpError(401, 'Sign in to continue');
  res.locals.user = user;
  next();
};

export const requireRole =
  (minimum: Role): RequestHandler =>
  (_req, res, next) => {
    if (!hasRole(res.locals.user.role, minimum)) {
      throw new HttpError(403, "Your account doesn't have access to do this");
    }
    next();
  };
