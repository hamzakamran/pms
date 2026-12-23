import mongoose from 'mongoose';
import { app } from './app';
import { env } from './env';
import { ensureFirstAdmin } from './lib/first-admin';
import { SessionModel } from './models/session';
import { UserModel } from './models/user';

await mongoose.connect(env.MONGODB_URI);
// Unique indexes must exist before the first write.
await Promise.all([UserModel.init(), SessionModel.init()]);
await ensureFirstAdmin();

const server = app.listen(env.PORT, (error) => {
  // Express 5 reports startup failures, such as a port already in use, here.
  if (error) throw error;
  console.log(`API listening on http://localhost:${env.PORT}`);
});

function shutDown() {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}
process.on('SIGTERM', shutDown);
process.on('SIGINT', shutDown);
