import { formatStreet, nextMonth, type RentCollectionRow, todayIn, withDay } from '@pms/shared';
import { type ReactNode, useState } from 'react';
import { type Column, DataTable } from '@/components/data-table';
import { Section } from '@/components/details';
import { EmptyState } from '@/components/empty-state';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { useRentCollection } from '@/features/leases/use-leases';
import { useProperties } from '@/features/properties/use-properties';
import { formatAmount, formatMonth } from '@/lib/format';
import { CollectionChart, type CollectionMonth } from './collection-chart';

const PERIODS = [
  { value: '6', label: 'Last 6 months' },
  { value: '12', label: 'Last 12 months' },
  { value: 'this-year', label: 'This year' },
  { value: 'last-year', label: 'Last year' },
] as const;
type Period = (typeof PERIODS)[number]['value'];

/** The first day of each month in the period, oldest first, ending with the current one. */
function monthsIn(period: Period): string[] {
  const thisMonth = withDay(todayIn(), 1);
  const year = Number(thisMonth.slice(0, 4));
  const months: string[] = [];
  // The API sends everything since the start of last year.
  for (let month = `${year - 1}-01-01`; month <= thisMonth; month = nextMonth(month)) {
    months.push(month);
  }
  switch (period) {
    case 'this-year':
      return months.slice(12);
    case 'last-year':
      return months.slice(0, 12);
    default:
      return months.slice(-Number(period));
  }
}

function totalFor(month: string, rows: RentCollectionRow[]): CollectionMonth {
  const total = { month, paidCents: 0, dueCents: 0, lateCents: 0 };
  for (const row of rows) {
    if (row.month !== month) continue;
    total.paidCents += row.paidCents;
    total.dueCents += row.dueCents;
    total.lateCents += row.lateCents;
  }
  return total;
}

const columns: Column<CollectionMonth>[] = [
  {
    key: 'month',
    header: 'Month due',
    phone: 'title',
    sort: ({ month }) => month,
    cell: ({ month }) => formatMonth(month),
  },
  {
    key: 'paid',
    header: 'Paid',
    phone: 'side',
    align: 'right',
    width: 'md:w-32',
    sort: ({ paidCents }) => paidCents,
    cell: ({ paidCents }) => (
      <>
        {formatAmount(paidCents)}
        <span className="md:hidden"> paid</span>
      </>
    ),
  },
  {
    key: 'due',
    header: 'Not late yet',
    phone: 'meta',
    align: 'right',
    width: 'md:w-32',
    sort: ({ dueCents }) => dueCents,
    cell: ({ dueCents }) => (
      <>
        {formatAmount(dueCents)}
        <span className="md:hidden"> not late yet</span>
      </>
    ),
  },
  {
    key: 'late',
    header: 'Late',
    phone: 'aside',
    align: 'right',
    width: 'md:w-32',
    sort: ({ lateCents }) => lateCents,
    cell: ({ lateCents }) => (
      <>
        {formatAmount(lateCents)}
        <span className="md:hidden"> late</span>
      </>
    ),
  },
];

type FilterProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  children: ReactNode;
};

const Filter = ({ label, value, onChange, className, children }: FilterProps) => (
  <div className={className}>
    <NativeSelect
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {children}
    </NativeSelect>
  </div>
);

/** How much of each month's rent has been paid, by period, owner and property. */
export function RentCollection() {
  const query = useRentCollection();
  const { data: properties = [] } = useProperties();
  const [period, setPeriod] = useState<Period>('12');
  const [ownerId, setOwnerId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [asTable, setAsTable] = useState(false);

  const rows = query.data ?? [];
  // Archived properties stay in the list while they have rent to show.
  const withRent = new Set(rows.map((row) => row.propertyId));
  const listed = properties
    .filter(({ id }) => withRent.has(id))
    .toSorted((a, b) =>
      formatStreet(a.address).localeCompare(formatStreet(b.address), 'en', { numeric: true }),
    );
  const owners = [
    ...new Map(listed.map((property) => [property.ownerId, property.ownerName])),
  ].sort(([, a], [, b]) => a.localeCompare(b));
  const ofOwner = listed.filter((property) => !ownerId || property.ownerId === ownerId);
  const chosen = new Set(
    ofOwner.filter(({ id }) => !propertyId || id === propertyId).map(({ id }) => id),
  );
  const isFiltered = ownerId !== '' || propertyId !== '';
  const matching = isFiltered ? rows.filter((row) => chosen.has(row.propertyId)) : rows;
  const months = monthsIn(period).map((month) => totalFor(month, matching));
  const isEmpty = months.every((month) => month.paidCents + month.dueCents + month.lateCents === 0);

  return (
    <Section
      title="Rent collection"
      action={
        rows.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setAsTable(!asTable)}>
            {asTable ? 'Show as chart' : 'Show as table'}
          </Button>
        )
      }
    >
      <QueryStatus query={query} loading="Loading rent collection…" />
      {query.data?.length === 0 && (
        <EmptyState title="No rent due yet">
          Each month's rent shows up here once a lease has started.
        </EmptyState>
      )}
      {rows.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
            <Filter
              label="Period"
              value={period}
              onChange={(value) => setPeriod(value as Period)}
              className="max-md:col-span-2"
            >
              {PERIODS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Filter>
            <Filter
              label="Owner"
              value={ownerId}
              onChange={(value) => {
                setOwnerId(value);
                setPropertyId('');
              }}
            >
              <option value="">All owners</option>
              {owners.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Filter>
            <Filter label="Property" value={propertyId} onChange={setPropertyId}>
              <option value="">All properties</option>
              {ofOwner.map(({ id, address }) => (
                <option key={id} value={id}>
                  {formatStreet(address)}
                </option>
              ))}
            </Filter>
          </div>
          {isEmpty ? (
            <EmptyState title="No rent was due">
              Choose a different period, owner or property.
            </EmptyState>
          ) : asTable ? (
            <DataTable
              label="Rent collection by month"
              columns={columns}
              rows={months.toReversed()}
              rowKey={({ month }) => month}
            />
          ) : (
            <CollectionChart months={months} />
          )}
        </>
      )}
    </Section>
  );
}
