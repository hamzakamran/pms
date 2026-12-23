import {
  type Address,
  formatDate,
  formatHome,
  formatPhone,
  formatStreet,
  type Lease,
  type Owner,
  OWNER_TYPE_LABELS,
} from '@pms/shared';

export { formatDate, formatHome, formatPhone, formatStreet };

const wholeDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const dollarsAndCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatMoney = (cents: number) =>
  (cents % 100 === 0 ? wholeDollars : dollarsAndCents).format(cents / 100);

/** Always with cents, so amounts line up in a table column. */
export const formatAmount = (cents: number) => dollarsAndCents.format(cents / 100);

const mediumDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

/** For moments in time, shown in the viewer's time zone. */
export const formatMoment = (iso: string) => mediumDate.format(new Date(iso));

export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const formatCity = ({ city, state, zip }: Address) => `${city}, ${state} ${zip}`;

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const describeOwner = ({ type, relationship }: Owner) =>
  `${OWNER_TYPE_LABELS[type]}, ${relationship === 'family' ? 'our family' : 'client'}`;

export const formatNames = (people: { name: string }[]) =>
  people.map(({ name }) => name).join(', ');

export const formatLeaseDates = ({ startDate, endDate }: Pick<Lease, 'startDate' | 'endDate'>) =>
  endDate
    ? `${formatDate(startDate)} to ${formatDate(endDate)}`
    : `From ${formatDate(startDate)}, month to month`;

const ordinalRules = new Intl.PluralRules('en-US', { type: 'ordinal' });
const ORDINAL_ENDINGS: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'st',
  two: 'nd',
  few: 'rd',
};

/** 1 becomes "1st". */
export const ordinal = (value: number) =>
  `${value}${ORDINAL_ENDINGS[ordinalRules.select(value)] ?? 'th'}`;

const monthAndYear = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** The month a calendar date falls in, such as "May 2027". */
export const formatMonth = (date: string) => monthAndYear.format(new Date(`${date}T00:00:00Z`));

const weekdayAndDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

/** Such as "Tuesday, May 4". */
export const formatToday = () => weekdayAndDate.format(new Date());
