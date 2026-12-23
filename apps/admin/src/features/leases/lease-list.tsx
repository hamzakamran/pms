import { type Lease, LEASE_STATUSES } from '@pms/shared';
import { CellNote, type Column, DataTable } from '@/components/data-table';
import {
  formatAmount,
  formatDate,
  formatHome,
  formatLeaseDates,
  formatMoney,
  formatNames,
} from '@/lib/format';
import { LeaseBadge } from './lease-badge';

type By = 'home' | 'tenants' | 'dates';
type Props = {
  label: string;
  leases: Lease[];
  /** What tells the leases apart on this screen. */
  by: By;
};

function Heading({ lease, by }: { lease: Lease; by: By }) {
  if (by === 'home') return formatHome(lease);
  if (by === 'dates') return formatLeaseDates(lease);
  const names = formatNames(lease.tenants);
  if (!lease.unitLabel) return names;
  return (
    <>
      {lease.unitLabel}
      <CellNote>{names}</CellNote>
    </>
  );
}

const HEADERS: Record<By, string> = { home: 'Home', tenants: 'Lease', dates: 'Dates' };

const dateColumns: Column<Lease>[] = [
  { key: 'dates', header: 'Dates', phone: 'meta', phoneOnly: true, cell: formatLeaseDates },
  {
    key: 'start',
    header: 'Starts',
    phone: 'hidden',
    needs: 'medium',
    width: 'md:w-28',
    sort: ({ startDate }) => startDate,
    cell: ({ startDate }) => formatDate(startDate),
  },
  {
    key: 'end',
    header: 'Ends',
    phone: 'hidden',
    width: 'md:w-32',
    sort: ({ endDate }) => endDate,
    cell: ({ endDate }) =>
      endDate ? formatDate(endDate) : <span className="text-muted-foreground">Month to month</span>,
  },
];

const columnsFor = (by: By): Column<Lease>[] => [
  {
    key: 'lease',
    header: HEADERS[by],
    phone: 'title',
    sort: (lease) =>
      by === 'home'
        ? formatHome(lease)
        : by === 'dates'
          ? lease.startDate
          : (lease.unitLabel ?? formatNames(lease.tenants)),
    cell: (lease) => <Heading lease={lease} by={by} />,
  },
  ...(by === 'dates' ? [] : dateColumns),
  {
    key: 'status',
    header: 'Status',
    phone: 'aside',
    width: 'md:w-30',
    sort: ({ status }) => LEASE_STATUSES.indexOf(status),
    cell: ({ status }) => <LeaseBadge status={status} />,
  },
  {
    key: 'rent',
    header: 'Monthly rent',
    phone: 'side',
    align: 'right',
    width: 'md:w-30',
    sort: ({ rentCents }) => rentCents,
    cell: ({ rentCents }) => (
      <>
        <span className="md:hidden">{formatMoney(rentCents)} a month</span>
        <span className="max-md:hidden">{formatAmount(rentCents)}</span>
      </>
    ),
  },
];

export const LeaseList = ({ label, leases, by }: Props) => (
  <DataTable
    label={label}
    columns={columnsFor(by)}
    rows={leases}
    rowKey={({ id }) => id}
    rowLink={({ id }) => `/leases/${id}`}
  />
);
