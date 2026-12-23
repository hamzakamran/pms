import { isOccupied, type RentRow, todayIn } from '@pms/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { FilterTabs } from '@/components/filter-tabs';
import { QueryStatus } from '@/components/query-status';
import { SearchField } from '@/components/search-field';
import { Stats } from '@/components/stats';
import { Button } from '@/components/ui/button';
import { useRent } from '@/features/leases/use-leases';
import { OwedBar } from '@/features/rent/owed-bar';
import { isRefund, RentTable } from '@/features/rent/rent-table';
import { PageHeader } from '@/layout/page-header';
import { formatHome, formatMoney, formatMonth, formatNames, plural } from '@/lib/format';
import { matchesSearch } from '@/lib/search';

type Group = 'late' | 'due' | 'refund' | 'paid';
type Filter = Group | 'all';

/** In the order they need attention. */
const GROUPS: { value: Group; label: string }[] = [
  { value: 'late', label: 'Late' },
  { value: 'due', label: 'Due' },
  { value: 'refund', label: 'To return to past tenants' },
  { value: 'paid', label: 'Paid up' },
];

function groupOf(row: RentRow): Group {
  if (isRefund(row)) return 'refund';
  if (row.status === 'partial') return 'due';
  return row.status;
}
const rank = (row: RentRow) => GROUPS.findIndex(({ value }) => value === groupOf(row));

function RentOverview({
  rows,
  receivedThisMonthCents,
}: {
  rows: RentRow[];
  receivedThisMonthCents: number;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const sum = (amount: (row: RentRow) => number) =>
    rows.reduce((total, row) => total + amount(row), 0);
  const count = (group: Group) => rows.filter((row) => groupOf(row) === group).length;

  const lateCents = sum((row) => row.lateCents);
  const owedCents = sum((row) => Math.max(0, row.balanceCents));
  const current = rows.filter(({ lease }) => isOccupied(lease.status));
  const options = [
    { value: 'all' as const, label: 'All', count: rows.length },
    ...GROUPS.map((group) => ({ ...group, count: count(group.value) })).filter(
      (option) => option.count > 0,
    ),
  ];
  // Recording a payment can empty the group being shown.
  const active = options.some(({ value }) => value === filter) ? filter : 'all';
  const shown = rows
    .filter((row) => active === 'all' || groupOf(row) === active)
    .filter(({ lease }) => matchesSearch(search, [formatHome(lease), formatNames(lease.tenants)]))
    .toSorted((a, b) => rank(a) - rank(b));

  return (
    <div className="grid gap-6">
      <Stats
        items={[
          {
            label: 'Total owed',
            value: formatMoney(owedCents),
            detail:
              owedCents === 0 ? (
                'Everyone is paid up'
              ) : lateCents === owedCents ? (
                'All of it late'
              ) : (
                <OwedBar lateCents={lateCents} owedCents={owedCents} />
              ),
          },
          {
            label: 'Late',
            value: formatMoney(lateCents),
            detail: count('late') > 0 ? plural(count('late'), 'home') : 'No one is late',
          },
          {
            label: 'Received this month',
            value: formatMoney(receivedThisMonthCents),
            detail: formatMonth(todayIn()),
          },
          {
            label: 'Monthly rent',
            value: formatMoney(current.reduce((total, { lease }) => total + lease.rentCents, 0)),
            detail: `From ${plural(current.length, 'current lease')}`,
          },
        ]}
      />
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterTabs
            label="Filter by status"
            options={options}
            value={active}
            onChange={setFilter}
          />
          <SearchField
            label="Search rent"
            placeholder="Search by home or tenant"
            value={search}
            onChange={setSearch}
          />
        </div>
        {shown.length > 0 ? (
          <RentTable key={active} label="Rent by home" rows={shown} />
        ) : (
          <EmptyState title={`Nothing matches “${search}”`}>
            Try part of an address or a tenant's name.
          </EmptyState>
        )}
      </div>
    </div>
  );
}

export function RentPage() {
  const query = useRent();
  return (
    <>
      <PageHeader title="Rent" subtitle="What every home owes, and what has come in" />
      <QueryStatus query={query} loading="Loading rent…" />
      {query.data?.rows.length === 0 && (
        <EmptyState
          title="No rent to track yet"
          action={
            <Button asChild>
              <Link to="/properties">Go to properties</Link>
            </Button>
          }
        >
          Open a property and add its lease to start.
        </EmptyState>
      )}
      {query.data && query.data.rows.length > 0 && <RentOverview {...query.data} />}
    </>
  );
}
