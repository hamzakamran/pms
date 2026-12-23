import { todayIn } from '@pms/shared';
import { env } from '../env';
import { HttpError } from './http-error';

/** Today where the business is. The server itself runs in UTC, which is already tomorrow by evening. */
export const today = () => todayIn(env.TIME_ZONE);

export function requirePastDate(date: string | undefined, field = 'date') {
  if (date && date > today()) {
    throw new HttpError(400, 'The date is in the future', {
      [field]: "This can't be in the future",
    });
  }
}
