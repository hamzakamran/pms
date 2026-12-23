import type { RentRow } from '@pms/shared';
import { Link } from 'react-router';
import { FormDialog } from '@/components/form-dialog';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { formatDate, formatHome, formatMoney, formatNames } from '@/lib/format';
import { describeBalance } from './balance';
import { PaymentForm } from './entry-form';
import { RentBadge } from './rent-badge';

/** The tenants have left and money is owed back to them. */
export const isRefund = ({ lease, balanceCents }: RentRow) =>
  lease.status === 'ended' && balanceCents < 0;

export function RentRowItem({ row }: { row: RentRow }) {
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
