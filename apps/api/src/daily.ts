import mongoose from 'mongoose';
import { env } from './env';
import { connectGmail } from './lib/mail';
import { sendReminders } from './lib/reminders';
import { deleteUnfinishedUploads } from './lib/unfinished-uploads';

/** The daily job. Safe to run more than once a day, and to miss a day. */
const tasks: [name: string, run: () => Promise<string>][] = [
  ['Reminders', () => sendReminders(connectGmail())],
  ['Uploads', deleteUnfinishedUploads],
];

await mongoose.connect(env.MONGODB_URI);
for (const [name, run] of tasks) {
  try {
    console.log(`${name}: ${await run()}`);
  } catch (error) {
    // One failing task must not stop the others.
    console.error(`${name} failed:`, error);
    process.exitCode = 1;
  }
}
await mongoose.disconnect();
