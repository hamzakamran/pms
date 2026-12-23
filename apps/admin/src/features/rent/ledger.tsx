import {
  addDays,
  type LeaseDetail,
  type LedgerEntry,
  type LedgerLine,
  nextMonth,
  PAYMENT_METHOD_LABELS,
} from '@pms/shared';
import { Pencil } from 'lucide-react';
import { ArchiveButton } from '@/components/archive-button';
import { ArchivedList } from '@/components/archived-list';
import { type Column, DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FormDialog, FormExtra } from '@/components/form-dialog';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { leaseRefreshKeys } from '@/features/leases/use-leases';
import { formatAmount, formatDate, formatMonth } from '@/lib/format';
import { AdjustmentForm, PaymentForm } from './entry-form';
import { RentBadge } from './rent-badge';

function describeEntry({ type, method, reference, description }: LedgerEntry) {
  if (type !== 'payment') return description ?? 'Adjustment';
  const details = [method && PAYMENT_METHOD_LABELS[method], reference].filter(Boolean);
  return details.length > 0 ? `Payment (${details.join(', ')})` : 'Payment';
}

function describeLine({ kind, period, description, entry }: LedgerLine) {
  if (entry) return describeEntry(entry);
  if (period) {
    const { from, to } = period;
    const wholeMonth = from.endsWith('-01') && to === addDays(nextMonth(from), -1);
    return wholeMonth
      ? `Rent for ${formatMonth(from)}`
      : `Rent, ${formatDate(from)} to ${formatDate(to)}`;
  }
  if (kind === 'deposit') return 'Security deposit applied';
  if (kind === 'deposit_returned') return 'Deposit returned to tenants';
  return description ?? 'Deduction';
}

function EntryActions({ leaseId, entry }: { leaseId: string; entry: LedgerEntry }) {
  const name = `${describeEntry(entry)}, ${formatDate(entry.date)}`;
  const what = entry.type;
  const archive = { path: `/ledger-entries/${entry.id}`, refresh: leaseRefreshKeys, what };
  if (entry.archivedAt) return <ArchiveButton {...archive} archived name={name} />;
  const Form = entry.type === 'payment' ? PaymentForm : AdjustmentForm;
  return (
    <FormDialog
      title={`Edit ${what}`}
      description={`Recorded by ${entry.recordedByName}. Archive it if it was added by mistake.`}
      trigger={
        <Button variant="ghost" size="icon" aria-label={`Edit ${name}`}>
          <Pencil aria-hidden />
        </Button>
      }
    >
      {(close) => (
        <>
          <Form leaseId={leaseId} entry={entry} onSaved={close} />
          <FormExtra>
            <ArchiveButton {...archive} archived={false} onDone={close} />
          </FormExtra>
        </>
      )}
    </FormDialog>
  );
}

type Row = LedgerLine & {
  /** What the tenants owed once this line was counted. */
  balanceAfterCents: number;
};

/** The lines run oldest first, so each balance builds on the one before it. */
function withBalances(lines: LedgerLine[]): Row[] {
  let balanceAfterCents = 0;
  return lines.map((line) => {
    balanceAfterCents += line.amountCents;
    return { ...line, balanceAfterCents };
  });
}

const formatSigned = (cents: number) =>
  cents < 0 ? `\u2212${formatAmount(-cents)}` : formatAmount(cents);

const columnsFor = (leaseId: string): Column<Row>[] => [
  {
    key: 'description',
    header: 'Description',
    phone: 'title',
    cell: (line) => <span className="font-medium">{describeLine(line)}</span>,
  },
  {
    key: 'date',
    header: 'Date',
    phone: 'meta',
    width: 'md:w-28',
    cell: ({ date }) => formatDate(date),
  },
  {
    key: 'status',
    header: 'Status',
    phone: 'aside',
    width: 'md:w-24',
    cell: ({ status }) => status && <RentBadge status={status} />,
  },
  {
    key: 'amount',
    header: 'Amount',
    phone: 'side',
    phoneOnly: true,
    cell: ({ amountCents }) => (
      <span className={amountCents < 0 ? 'text-success' : undefined}>
        {formatSigned(amountCents)}
      </span>
    ),
  },
  {
    key: 'charge',
    header: 'Charges',
    phone: 'hidden',
    align: 'right',
    width: 'md:w-24',
    cell: ({ amountCents }) => amountCents >= 0 && formatAmount(amountCents),
  },
  {
    key: 'credit',
    header: 'Payments',
    phone: 'hidden',
    align: 'right',
    width: 'md:w-24',
    cell: ({ amountCents }) =>
      amountCents < 0 && <span className="text-success">{formatAmount(-amountCents)}</span>,
  },
  {
    key: 'balance',
    header: 'Balance',
    phone: 'hidden',
    align: 'right',
    needs: 'medium',
    width: 'md:w-24',
    cell: ({ balanceAfterCents }) => (
      <span className="text-muted-foreground">{formatSigned(balanceAfterCents)}</span>
    ),
  },
  {
    key: 'actions',
    header: 'Edit',
    hideHeader: true,
    phone: 'action',
    align: 'right',
    width: 'md:w-14',
    cell: ({ entry }) => (
      <CanEdit>
        {/* Keeps the amounts aligned on phones, where some lines can't be edited. */}
        <span className="block w-11 md:w-auto">
          {entry && <EntryActions leaseId={leaseId} entry={entry} />}
        </span>
      </CanEdit>
    ),
  },
];

const archivedColumnsFor = (leaseId: string): Column<LedgerEntry>[] => [
  {
    key: 'description',
    header: 'Description',
    phone: 'title',
    cell: (entry) => <span className="font-medium">{describeEntry(entry)}</span>,
  },
  {
    key: 'date',
    header: 'Date',
    phone: 'meta',
    width: 'md:w-32',
    cell: ({ date }) => formatDate(date),
  },
  {
    key: 'amount',
    header: 'Amount',
    phone: 'side',
    align: 'right',
    width: 'md:w-28',
    cell: ({ amountCents }) => formatAmount(amountCents),
  },
  {
    key: 'actions',
    header: 'Restore',
    hideHeader: true,
    phone: 'below',
    align: 'right',
    width: 'md:w-48',
    cell: (entry) => (
      <CanEdit>
        <span className="flex md:justify-end">
          <EntryActions leaseId={leaseId} entry={entry} />
        </span>
      </CanEdit>
    ),
  },
];

/** Everything charged and received, newest first. */
export function Ledger({ lease }: { lease: LeaseDetail }) {
  const rows = withBalances(lease.account.lines).toReversed();
  const archived = lease.entries.filter((entry) => entry.archivedAt);
  return (
    <>
      {rows.length === 0 ? (
        <EmptyState title="Nothing in the ledger yet">
          Rent appears here on the day it is due.
        </EmptyState>
      ) : (
        <DataTable
          label="Rent ledger"
          columns={columnsFor(lease.id)}
          rows={rows}
          rowKey={({ key }) => key}
        />
      )}
      <ArchivedList count={archived.length}>
        <DataTable
          label="Archived ledger entries"
          columns={archivedColumnsFor(lease.id)}
          rows={archived}
          rowKey={({ id }) => id}
        />
      </ArchivedList>
    </>
  );
}
