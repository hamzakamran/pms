import { type Address, type Lease, type Owner, OWNER_TYPE_LABELS } from '@pms/shared';

const wholeDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const dollarsAndCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatMoney = (cents: number) =>
  (cents % 100 === 0 ? wholeDollars : dollarsAndCents).format(cents / 100);

const mediumDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
const mediumUtcDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

/** For calendar dates (YYYY-MM-DD), which have no time zone. */
export const formatDate = (date: string) => mediumUtcDate.format(new Date(`${date}T00:00:00Z`));

/** For moments in time, shown in the viewer's time zone. */
export const formatMoment = (iso: string) => mediumDate.format(new Date(iso));

export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const formatStreet = ({ line1, line2 }: Address) => (line2 ? `${line1}, ${line2}` : line1);
export const formatCity = ({ city, state, zip }: Address) => `${city}, ${state} ${zip}`;

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const describeOwner = ({ type, relationship }: Owner) =>
  `${OWNER_TYPE_LABELS[type]}, ${relationship === 'family' ? 'our family' : 'client'}`;

/** The address of a leased unit, on one line. */
export const formatHome = ({ address, unitLabel }: Pick<Lease, 'address' | 'unitLabel'>) =>
  unitLabel ? `${formatStreet(address)}, ${unitLabel}` : formatStreet(address);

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
