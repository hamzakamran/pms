/** Helpers for calendar dates (YYYY-MM-DD strings), which compare correctly with < and >. */

const DAY_MS = 86_400_000;
const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);

export const addDays = (date: string, days: number) =>
  new Date(toTime(date) + days * DAY_MS).toISOString().slice(0, 10);

/** Both ends count, so a single day is 1. */
export const countDays = (from: string, to: string) => (toTime(to) - toTime(from)) / DAY_MS + 1;

/** Negative when `date` is before `today`. */
export const daysUntil = (date: string, today: string) => countDays(today, date) - 1;

/** `day` must be 28 or less, so it exists in every month. */
export const withDay = (date: string, day: number) =>
  `${date.slice(0, 8)}${String(day).padStart(2, '0')}`;

/** The same day next month. The day must be 28 or less. */
export const nextMonth = (date: string) =>
  withDay(addDays(withDay(date, 28), 4), Number(date.slice(8)));

export const earliest = (a: string, b: string) => (a < b ? a : b);
export const latest = (a: string, b: string) => (a > b ? a : b);

/** Today's calendar date in a time zone, or in the device's own when none is given. */
export function todayIn(timeZone?: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts();
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** The last day of a one-year lease. */
export function yearLater(startDate: string) {
  const [year = 0, month = 1, day = 1] = startDate.split('-').map(Number);
  return new Date(Date.UTC(year + 1, month - 1, day - 1)).toISOString().slice(0, 10);
}
