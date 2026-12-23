import { type Address, toPhoneDigits } from './common';

const mediumDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

/** For calendar dates (YYYY-MM-DD), which have no time zone. */
export const formatDate = (date: string) => mediumDate.format(new Date(`${date}T00:00:00Z`));

/** 512-555-0101, or as much of it as there is. Anything longer than a US number is left alone. */
export function formatPhone(phone: string) {
  const digits = toPhoneDigits(phone);
  if (digits.length > 10) return phone;
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)].filter(Boolean).join('-');
}

export const formatStreet = ({ line1, line2 }: Address) => (line2 ? `${line1}, ${line2}` : line1);

/** The address of a property or one of its units, on one line. */
export const formatHome = ({
  address,
  unitLabel,
}: {
  address: Address;
  unitLabel: string | null;
}) => (unitLabel ? `${formatStreet(address)}, ${unitLabel}` : formatStreet(address));
