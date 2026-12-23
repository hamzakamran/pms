import { idSchema, inviteUserSchema, updateUserSchema } from '@pms/shared';
import { Router } from 'express';
import { HttpError } from '../lib/http-error';
import { requireRole } from '../middleware/auth';
import { SessionModel } from '../models/session';
import { toUser, UserModel } from '../models/user';

export const usersRouter = Router();
usersRouter.use(requireRole('admin'));

usersRouter.get('/', async (_req, res) => {
  const users = await UserModel.find().sort({ name: 1 });
  res.json(users.map(toUser));
});

usersRouter.post('/', async (req, res) => {
  const input = inviteUserSchema.parse(req.body);
  if (await UserModel.exists({ email: input.email })) {
    throw new HttpError(409, 'Someone with this email is already on the list', {
      email: 'Already on the list',
    });
  }
  res.status(201).json(toUser(await UserModel.create(input)));
});

usersRouter.patch('/:id', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const input = updateUserSchema.parse(req.body);
  // Also guarantees there is always at least one active admin.
  if (res.locals.user._id.equals(id)) {
    throw new HttpError(400, "You can't change your own access. Ask another admin.");
  }
  const user = await UserModel.findByIdAndUpdate(id, input, { returnDocument: 'after' });
  if (!user) throw new HttpError(404, 'This person no longer exists');
  if (user.disabled) await SessionModel.deleteMany({ userId: user._id });
  res.json(toUser(user));
});
