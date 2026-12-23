import type { RentRow } from '@pms/shared';
import { CellNote, type Column, DataTable } from '@/components/data-table';
import { FormDialog } from '@/components/form-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { formatAmount, formatDate, formatHome, formatMoney, formatNames } from '@/lib/format';
import { describeBalance } from './balance';
import { PaymentForm } from './entry-form';
import { RentBadge } from './rent-badge';

/** The tenants have left and money is owed back to them. */
export const isRefund = ({ lease, balanceCents }: RentRow) =>
  lease.status === 'ended' && balanceCents < 0;

function RecordPayment({ row }: { row: RentRow }) {
  const { lease, balanceCents } = row;
  const home = formatHome(lease);
  return (
    <CanEdit>
      <FormDialog
        title="Record payment"
        description={`${home}, ${formatNames(lease.tenants)}`}
        trigger={
          <Button
            variant={balanceCents > 0 ? 'outline' : 'ghost'}
            size="sm"
            aria-label={`Record payment for ${home}`}
          >
            <span className="md:hidden">Pay</span>
            <span className="hidden md:inline">Record payment</span>
          </Button>
        }
      >
        {(close) => <PaymentForm leaseId={lease.id} owedCents={balanceCents} onSaved={close} />}
      </FormDialog>
    </CanEdit>
  );
}

/** Explains a balance that isn't simply owed in full. */
function balanceNote({ lease, balanceCents, lateCents }: RentRow) {
  if (balanceCents < 0) return lease.status === 'ended' ? 'to return' : 'paid ahead';
  return lateCents > 0 && lateCents < balanceCents ? `${formatMoney(lateCents)} late` : null;
}

const columns: Column<RentRow>[] = [
  {
    key: 'home',
    header: 'Home',
    phone: 'tallTitle',
    sort: ({ lease }) => formatHome(lease),
    cell: ({ lease }) => (
      <>
        {formatHome(lease)}
        <CellNote>
          {formatNames(lease.tenants)}
          {lease.status === 'ended' && ', moved out'}
        </CellNote>
      </>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    phone: 'aside',
    width: 'md:w-28',
    cell: (row) =>
      isRefund(row) ? (
        <StatusBadge tone="info">To return</StatusBadge>
      ) : (
        <RentBadge status={row.status} />
      ),
  },
  {
    key: 'balance',
    header: 'Balance',
    phone: 'side',
    align: 'right',
    width: 'md:w-28',
    sort: ({ balanceCents }) => balanceCents,
    cell: (row) => {
      const note = balanceNote(row);
      return (
        <>
          <span className="md:hidden">{describeBalance(row.balanceCents, row.lease.status)}</span>
          <span className="max-md:hidden">
            <span className={row.balanceCents > 0 ? 'font-medium' : 'text-muted-foreground'}>
              {formatAmount(Math.abs(row.balanceCents))}
            </span>
            {note && <CellNote>{note}</CellNote>}
          </span>
        </>
      );
    },
  },
  {
    key: 'next',
    header: 'Next rent',
    phone: 'hidden',
    align: 'right',
    needs: 'medium',
    width: 'md:w-28',
    sort: ({ nextRent }) => nextRent?.dueDate,
    cell: ({ nextRent }) =>
      nextRent && (
        <>
          {formatAmount(nextRent.amountCents)}
          <CellNote>{formatDate(nextRent.dueDate)}</CellNote>
        </>
      ),
  },
  {
    key: 'pay',
    header: 'Record payment',
    hideHeader: true,
    phone: 'action',
    align: 'right',
    width: 'md:w-40',
    interactive: true,
    cell: (row) => (isRefund(row) ? null : <RecordPayment row={row} />),
  },
];

type Props = {
  label: string;
  rows: RentRow[];
  /** Off where every row has the same one. */
  showStatus?: boolean;
};

export const RentTable = ({ label, rows, showStatus = true }: Props) => (
  <DataTable
    label={label}
    columns={showStatus ? columns : columns.filter(({ key }) => key !== 'status')}
    rows={rows}
    rowKey={({ lease }) => lease.id}
    rowLink={({ lease }) => `/leases/${lease.id}`}
  />
);
