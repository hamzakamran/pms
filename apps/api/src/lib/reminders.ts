import { type Deadline, describeDeadline, formatDate, REMINDER_DAYS } from '@pms/shared';
import mongoose from 'mongoose';
import { env } from '../env';
import { ReminderModel } from '../models/reminder';
import { UserModel } from '../models/user';
import { loadDeadlines } from './deadlines';
import type { Mailer } from './mail';

/** A run that hasn't finished after this long is assumed to have crashed. */
const CLAIM_MINUTES = 60;

/**
 * The reminder a deadline is due for: the shortest period it falls within. A missed run is caught
 * up the next day, because the deadline is still within the same period.
 */
function reminderKey({ kind, recordId, date, daysLeft }: Deadline) {
  const period = REMINDER_DAYS.findLast((days) => daysLeft <= days);
  if (daysLeft < 0 || period === undefined) return null;
  return `${kind}:${recordId}:${date}:${period}`;
}

/** Reserves a reminder for this run. False when it was already sent or another run has it. */
async function claim(key: string) {
  const now = new Date();
  const abandoned = new Date(now.getTime() - CLAIM_MINUTES * 60_000);
  try {
    await ReminderModel.updateOne(
      { _id: key, sentAt: null, claimedAt: { $lt: abandoned } },
      { $set: { claimedAt: now } },
      { upsert: true },
    );
    return true;
  } catch (error) {
    // The record exists but didn't match, so adding it again is refused.
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) return false;
    throw error;
  }
}

const describeDaysLeft = (days: number) =>
  days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;

function writeEmail(deadlines: Deadline[]) {
  const [first] = deadlines;
  const subject =
    deadlines.length === 1 && first
      ? `${describeDeadline(first)} ${formatDate(first.date)}: ${first.name}`
      : `${deadlines.length} upcoming deadlines`;
  const items = deadlines.map((deadline) =>
    [
      `${describeDeadline(deadline)} ${formatDate(deadline.date)} (${describeDaysLeft(deadline.daysLeft)})`,
      `${deadline.name}: ${deadline.detail}`,
      `${env.APP_ORIGIN}${deadline.path}`,
    ].join('\n'),
  );
  return { subject, text: `${items.join('\n\n')}\n` };
}

/** Emails admins and managers about deadlines they haven't been reminded of yet. */
export async function sendReminders(mailer: Mailer): Promise<string> {
  // Checked even when nothing is due, so a revoked password is noticed before it matters.
  await mailer.check();
  const users = await UserModel.find({ role: { $in: ['admin', 'manager'] }, disabled: false });
  if (users.length === 0) return 'No admins or managers to remind';

  const claimed: { key: string; deadline: Deadline }[] = [];
  const keys = () => claimed.map(({ key }) => key);
  try {
    for (const deadline of await loadDeadlines()) {
      const key = reminderKey(deadline);
      if (key && (await claim(key))) claimed.push({ key, deadline });
    }
    if (claimed.length === 0) return 'No new reminders';
    await mailer.send({
      to: users.map((user) => user.email),
      ...writeEmail(claimed.map(({ deadline }) => deadline)),
    });
  } catch (error) {
    // Released so the next run tries again.
    await ReminderModel.deleteMany({ _id: { $in: keys() } });
    throw error;
  }
  await ReminderModel.updateMany({ _id: { $in: keys() } }, { $set: { sentAt: new Date() } });
  return `Sent ${claimed.length} reminders to ${users.length} people`;
}
