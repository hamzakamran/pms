import {
  addDays,
  type LeaseDetail,
  type LedgerEntry,
  type LedgerLine,
  nextMonth,
  PAYMENT_METHOD_LABELS,
} from '@pms/shared';
import { cn } from 'cn';
import { Pencil } from 'lucide-react';
import { ArchiveButton } from '@/components/archive-button';
import { ArchivedList } from '@/components/archived-list';
import { FormDialog } from '@/components/form-dialog';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { leaseRefreshKeys } from '@/features/leases/use-leases';
import { formatDate, formatMoney, formatMonth } from '@/lib/format';
import { AdjustmentForm, PaymentForm } from './entry-form';
import { RentBadge } from './rent-badge';

const listStyle = 'divide-y rounded-lg border bg-card';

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
          <ArchiveButton {...archive} archived={false} onDone={close} />
        </>
      )}
    </FormDialog>
  );
}

/** Everything charged and received, newest first. */
export function Ledger({ lease }: { lease: LeaseDetail }) {
  const lines = lease.account.lines.toReversed();
  const archived = lease.entries.filter((entry) => entry.archivedAt);
  return (
    <div>
      {lines.length === 0 ? (
        <p className="text-muted-foreground">
          Nothing yet. Rent appears here on the day it is due.
        </p>
      ) : (
        <ul className={listStyle}>
          {lines.map((line) => (
            <li key={line.key} className="flex min-h-18 items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium break-words">{describeLine(line)}</p>
                <p className="text-sm text-muted-foreground">{formatDate(line.date)}</p>
              </div>
              <div className="flex flex-col items-end gap-1 md:flex-row md:items-center md:gap-4">
                {line.status && <RentBadge status={line.status} />}
                <p
                  className={cn(
                    'md:min-w-24 md:text-right',
                    line.amountCents < 0 && 'text-primary',
                  )}
                >
                  {formatMoney(line.amountCents)}
                </p>
              </div>
              <CanEdit>
                {/* Keeps the amounts aligned on lines that can't be edited. */}
                <div className="w-11 shrink-0 md:w-9">
                  {line.entry && <EntryActions leaseId={lease.id} entry={line.entry} />}
                </div>
              </CanEdit>
            </li>
          ))}
        </ul>
      )}
      <ArchivedList count={archived.length}>
        <ul className={listStyle}>
          {archived.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium break-words">{describeEntry(entry)}</p>
                <p className="text-sm text-muted-foreground">
                  {formatMoney(entry.amountCents)}, {formatDate(entry.date)}
                </p>
              </div>
              <CanEdit>
                <EntryActions leaseId={lease.id} entry={entry} />
              </CanEdit>
            </li>
          ))}
        </ul>
      </ArchivedList>
    </div>
  );
}
