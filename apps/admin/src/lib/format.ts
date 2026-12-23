import { type Address, type Owner, OWNER_TYPE_LABELS } from '@pms/shared';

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
