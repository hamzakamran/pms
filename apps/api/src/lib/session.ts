import { createHash, randomBytes } from 'node:crypto';
import type { CookieOptions, Response } from 'express';
import type { Types } from 'mongoose';
import { isProduction } from '../env';
import { SessionModel } from '../models/session';

export const SESSION_COOKIE = 'pms_session';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
};

// Only the hash is stored, so a database leak doesn't expose usable sessions.
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function startSession(res: Response, userId: Types.ObjectId) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_MS);
  await SessionModel.create({ tokenHash: hashToken(token), userId, expiresAt });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, expires: expiresAt });
}

export function findSession(token: string) {
  return SessionModel.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
}

export async function endSession(res: Response, token: string | undefined) {
  if (token) await SessionModel.deleteOne({ tokenHash: hashToken(token) });
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
