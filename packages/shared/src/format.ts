import type { Address } from './common';

const mediumDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

/** For calendar dates (YYYY-MM-DD), which have no time zone. */
export const formatDate = (date: string) => mediumDate.format(new Date(`${date}T00:00:00Z`));

export const formatStreet = ({ line1, line2 }: Address) => (line2 ? `${line1}, ${line2}` : line1);

/** The address of a property or one of its units, on one line. */
export const formatHome = ({
  address,
  unitLabel,
}: {
  address: Address;
  unitLabel: string | null;
}) => (unitLabel ? `${formatStreet(address)}, ${unitLabel}` : formatStreet(address));
