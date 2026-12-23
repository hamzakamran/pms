import { createHash } from 'node:crypto';
import { mongo } from 'mongoose';

/**
 * Sample records all have ids starting with this, so they can be told apart from real ones. The
 * start of an id is its creation time, and nothing here was created in that second of June 2020.
 */
const PREFIX = '5eed5eed';

/** The same key always gives the same id, so links to sample records survive seeding again. */
export const seedId = (kind: string, key: string) =>
  PREFIX + createHash('sha256').update(`${kind}:${key}`).digest('hex').slice(0, 16);

export const SEED_IDS = {
  $gte: new mongo.ObjectId(PREFIX.padEnd(24, '0')),
  $lte: new mongo.ObjectId(PREFIX.padEnd(24, 'f')),
};
/** Reminder ids are text that contains the id of the record they are about. */
export const SEED_REMINDER_IDS = { $regex: `^[a-z]+:${PREFIX}` };
