import type { RentRow } from '@pms/shared';
import { Link } from 'react-router';
import { Section } from '@/components/details';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { useRent } from '@/features/leases/use-leases';
import { describeBalance } from '@/features/rent/balance';
import { PaymentForm } from '@/features/rent/entry-form';
import { RentBadge } from '@/features/rent/rent-badge';
import { PageHeader } from '@/layout/page-header';
import { formatDate, formatHome, formatMoney, formatNames } from '@/lib/format';

const isRefund = ({ lease, balanceCents }: RentRow) => lease.status === 'ended' && balanceCents < 0;

const groups: { title: string; includes: (row: RentRow) => boolean }[] = [
  { title: 'Late', includes: ({ status }) => status === 'late' },
  { title: 'Due', includes: ({ status }) => status === 'due' || status === 'partial' },
  { title: 'To return to past tenants', includes: isRefund },
  { title: 'Paid up', includes: (row) => row.status === 'paid' && !isRefund(row) },
];

function RentRowItem({ row }: { row: RentRow }) {
  const { lease, balanceCents, status, nextRent } = row;
  const home = formatHome(lease);
  return (
    <li className="flex items-center gap-4 pr-4 hover:bg-muted/50">
      <Link
        to={`/leases/${lease.id}`}
        className="grid min-w-0 flex-1 gap-1 p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[2fr_1fr] md:items-center md:gap-6"
      >
        <span className="min-w-0">
          <span className="block font-medium">{home}</span>
          <span className="block text-sm text-muted-foreground">
            {formatNames(lease.tenants)}
            {lease.status === 'ended' && ', moved out'}
          </span>
        </span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            {describeBalance(balanceCents, lease.status)}
            {status === 'partial' && <RentBadge status={status} />}
          </span>
          {nextRent && (
            <span className="block text-sm text-muted-foreground">
              Next: {formatMoney(nextRent.amountCents)} on {formatDate(nextRent.dueDate)}
            </span>
          )}
        </span>
      </Link>
      {!isRefund(row) && (
        <CanEdit>
          <FormDialog
            title="Record payment"
            description={`${home}, ${formatNames(lease.tenants)}`}
            trigger={
              <Button variant="outline" aria-label={`Record payment for ${home}`}>
                <span className="md:hidden">Pay</span>
                <span className="hidden md:inline">Record payment</span>
              </Button>
            }
          >
            {(close) => <PaymentForm leaseId={lease.id} owedCents={balanceCents} onSaved={close} />}
          </FormDialog>
        </CanEdit>
      )}
    </li>
  );
}

export function RentPage() {
  const query = useRent();
  const rows = query.data?.rows ?? [];
  const sum = (amount: (row: RentRow) => number) =>
    rows.reduce((total, row) => total + amount(row), 0);
  const totals = query.data && [
    { label: 'Late', cents: sum((row) => row.lateCents) },
    { label: 'Total owed', cents: sum((row) => Math.max(0, row.balanceCents)) },
    { label: 'Received this month', cents: query.data.receivedThisMonthCents },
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
          <dl className="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 md:grid-cols-3">
            {totals.map(({ label, cents }) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-xl font-semibold">{formatMoney(cents)}</dd>
              </div>
            ))}
          </dl>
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
