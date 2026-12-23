import type { RentRow } from '@pms/shared';
import { Link } from 'react-router';
import { Section } from '@/components/details';
import { QueryStatus } from '@/components/query-status';
import { Stats } from '@/components/stats';
import { Button } from '@/components/ui/button';
import { useRent } from '@/features/leases/use-leases';
import { isRefund, RentRowItem } from '@/features/rent/rent-row';
import { PageHeader } from '@/layout/page-header';
import { formatMoney } from '@/lib/format';

const groups: { title: string; includes: (row: RentRow) => boolean }[] = [
  { title: 'Late', includes: ({ status }) => status === 'late' },
  { title: 'Due', includes: ({ status }) => status === 'due' || status === 'partial' },
  { title: 'To return to past tenants', includes: isRefund },
  { title: 'Paid up', includes: (row) => row.status === 'paid' && !isRefund(row) },
];

export function RentPage() {
  const query = useRent();
  const rows = query.data?.rows ?? [];
  const sum = (amount: (row: RentRow) => number) =>
    rows.reduce((total, row) => total + amount(row), 0);
  const totals = query.data && [
    { label: 'Late', value: formatMoney(sum((row) => row.lateCents)) },
    { label: 'Total owed', value: formatMoney(sum((row) => Math.max(0, row.balanceCents))) },
    { label: 'Received this month', value: formatMoney(query.data.receivedThisMonthCents) },
  ];

  return (
    <>
      <PageHeader title="Rent" />
      <QueryStatus query={query} loading="Loading rent…" />
      {query.data && rows.length === 0 && (
        <div className="grid justify-items-start gap-4">
          <p className="text-muted-foreground">
            No rent to track yet. Open a property and add its lease to start.
          </p>
          <Button asChild>
            <Link to="/properties">Go to properties</Link>
          </Button>
        </div>
      )}
      {totals && rows.length > 0 && (
        <div className="grid gap-8">
          <Stats items={totals} />
          {groups.map(({ title, includes }) => {
            const matching = rows.filter(includes);
            if (matching.length === 0) return null;
            return (
              <Section key={title} title={title}>
                <ul className="divide-y overflow-hidden rounded-lg border bg-card">
                  {matching.map((row) => (
                    <RentRowItem key={row.lease.id} row={row} />
                  ))}
                </ul>
              </Section>
            );
          })}
        </div>
      )}
    </>
  );
}
