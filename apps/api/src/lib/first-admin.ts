import { env } from '../env';
import { UserModel } from '../models/user';

/** Lets the first person in. Does nothing once an active admin exists. */
export async function ensureFirstAdmin() {
  if (await UserModel.exists({ role: 'admin', disabled: false })) return;
  const email = env.FIRST_ADMIN_EMAIL;
  await UserModel.updateOne(
    { email },
    { $set: { role: 'admin', disabled: false }, $setOnInsert: { name: email.split('@')[0] } },
    { upsert: true },
  );
  console.log('No active admin found, so FIRST_ADMIN_EMAIL was given admin access');
}
