import { googleSignInSchema } from '@pms/shared';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../env';
import { HttpError } from '../lib/http-error';
import { endSession, SESSION_COOKIE, startSession } from '../lib/session';
import { requireUser } from '../middleware/auth';
import { toUser, UserModel } from '../models/user';

const google = new OAuth2Client();

async function verifyGoogleCredential(credential: string) {
  try {
    const ticket = await google.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    return ticket.getPayload();
  } catch {
    return undefined;
  }
}

export const authRouter = Router();

authRouter.get('/config', (_req, res) => {
  res.json({ googleClientId: env.GOOGLE_CLIENT_ID });
});

authRouter.post(
  '/google',
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }),
  async (req, res) => {
    const { credential } = googleSignInSchema.parse(req.body);
    const profile = await verifyGoogleCredential(credential);
    if (!profile?.email || !profile.email_verified) {
      throw new HttpError(401, "Google couldn't confirm this account. Try signing in again.");
    }

    // The first sign-in matches the invited email; after that the Google account id is what counts.
    const user =
      (await UserModel.findOne({ googleId: profile.sub })) ??
      (await UserModel.findOne({
        email: profile.email.toLowerCase(),
        googleId: { $exists: false },
      }));
    if (!user || user.disabled) {
      throw new HttpError(403, `${profile.email} doesn't have access. Ask an admin to invite you.`);
    }

    user.googleId = profile.sub;
    user.pictureUrl = profile.picture;
    user.lastSignInAt = new Date();
    await user.save();

    await startSession(res, user._id);
    res.json(toUser(user));
  },
);

authRouter.get('/me', requireUser, (_req, res) => {
  res.json(toUser(res.locals.user));
});

authRouter.post('/sign-out', async (req, res) => {
  await endSession(res, req.cookies[SESSION_COOKIE]);
  res.status(204).end();
});
