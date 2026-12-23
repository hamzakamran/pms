import { type LeaseDetail } from '@pms/shared';
import { Fragment, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArchiveMenu } from '@/components/archive-button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DetailLayout, Details, Section } from '@/components/details';
import { FormDialog, FormExtra } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { LeaseBadge } from '@/features/leases/lease-badge';
import { EditLeaseForm, RenewLeaseForm } from '@/features/leases/lease-form';
import { LeaseList } from '@/features/leases/lease-list';
import { MoveOutForm } from '@/features/leases/move-out-form';
import { leaseRefreshKeys, useLease, useUndoMoveOut } from '@/features/leases/use-leases';
import { describeBalance } from '@/features/rent/balance';
import { AdjustmentForm, PaymentForm } from '@/features/rent/entry-form';
import { Ledger } from '@/features/rent/ledger';
import { RentBadge } from '@/features/rent/rent-badge';
import { PageHeader } from '@/layout/page-header';
import { showToast } from '@/lib/toast';
import { formatDate, formatHome, formatMoney, formatNames, ordinal, plural } from '@/lib/format';

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg bg-warning-soft px-4 py-3 text-pretty text-warning md:px-5">
      {children}
    </p>
  );
}

/** What needs doing about this lease, if anything. */
function LeaseNotice({ lease }: { lease: LeaseDetail }) {
  const { status, endDate, renewedFrom, moveOut } = lease;
  if (lease.archivedAt) return <Notice>This lease is archived, so its rent isn't counted.</Notice>;
  if (status === 'past_end' && endDate) {
    return (
      <Notice>
        This lease ended on {formatDate(endDate)}. Rent keeps adding up until you renew it or record
        the move-out.
      </Notice>
    );
  }
  if (status === 'ended' && !moveOut) {
    return <Notice>Record the move-out to settle the deposit and any unpaid rent.</Notice>;
  }
  if (renewedFrom && status === 'active') {
    return (
      <p className="text-muted-foreground">
        Renewed. The next lease starts {formatDate(renewedFrom)}.
      </p>
    );
  }
  return null;
}

function Balance({ lease }: { lease: LeaseDetail }) {
  const { balanceCents, lateCents, status, nextRent } = lease.account;
  const isRefund = lease.status === 'ended' && balanceCents < 0;
  return (
    <section
      aria-label="Balance"
      className="surface grid gap-4 p-4 md:flex md:items-center md:justify-between md:px-5 md:py-5"
    >
      <div className="grid gap-1">
        <h2 className="type-meta text-muted-foreground">Balance</h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="type-display">{describeBalance(balanceCents, lease.status)}</p>
          {balanceCents > 0 && <RentBadge status={status} />}
        </div>
        <p className="text-muted-foreground">
          {[
            isRefund &&
              (lease.moveOut
                ? 'Edit the move-out once you have returned it'
                : 'Record the move-out to settle this'),
            lateCents > 0 && lateCents < balanceCents && `${formatMoney(lateCents)} of it is late`,
            nextRent &&
              `Next rent: ${formatMoney(nextRent.amountCents)} on ${formatDate(nextRent.dueDate)}`,
          ]
            .filter(Boolean)
            .join('. ')}
        </p>
      </div>
      <CanEdit>
        <div className="flex flex-wrap gap-2 md:shrink-0 md:flex-row-reverse">
          {!isRefund && (
            <FormDialog title="Record payment" trigger={<Button>Record payment</Button>}>
              {(close) => (
                <PaymentForm leaseId={lease.id} owedCents={balanceCents} onSaved={close} />
              )}
            </FormDialog>
          )}
          <FormDialog
            title="Add charge or credit"
            description="Monthly rent is charged automatically."
            trigger={<Button variant="outline">Add charge or credit</Button>}
          >
            {(close) => <AdjustmentForm leaseId={lease.id} onSaved={close} />}
          </FormDialog>
        </div>
      </CanEdit>
    </section>
  );
}

function Terms({ lease, isLatest }: { lease: LeaseDetail; isLatest: boolean }) {
  const navigate = useNavigate();
  return (
    <Section title="Lease terms">
      <Details
        items={[
          {
            label: lease.tenants.length === 1 ? 'Tenant' : 'Tenants',
            value: lease.tenants.map((tenant, index) => (
              <Fragment key={tenant.id}>
                {index > 0 && ', '}
                <Link to={`/tenants/${tenant.id}`} className="text-link">
                  {tenant.name}
                </Link>
              </Fragment>
            )),
          },
          { label: 'Start date', value: formatDate(lease.startDate) },
          {
            label: 'End date',
            value: lease.endDate ? formatDate(lease.endDate) : 'Month to month',
          },
          { label: 'Monthly rent', value: formatMoney(lease.rentCents) },
          { label: 'Deposit', value: formatMoney(lease.depositCents) },
          {
            label: 'Rent due',
            value: `${ordinal(lease.dueDay)} of the month, late after ${plural(lease.graceDays, 'day')}`,
          },
          ...(lease.rentTrackedFrom
            ? [{ label: 'Rent tracked from', value: formatDate(lease.rentTrackedFrom) }]
            : []),
        ]}
      />
      {isLatest && !lease.moveOut && (
        <CanEdit>
          <div className="flex flex-wrap gap-2">
            <FormDialog
              title="Renew lease"
              description="This adds a new lease for the same home and keeps the current one as history. The balance carries over."
              trigger={<Button variant="outline">Renew lease</Button>}
            >
              {(close) => (
                <RenewLeaseForm
                  lease={lease}
                  onSaved={(renewal) => {
                    close();
                    void navigate(`/leases/${renewal.id}`);
                  }}
                />
              )}
            </FormDialog>
            {lease.status !== 'upcoming' && (
              <FormDialog
                title="Record move-out"
                trigger={<Button variant="outline">Record move-out</Button>}
              >
                {(close) => <MoveOutForm lease={lease} onSaved={close} />}
              </FormDialog>
            )}
          </div>
        </CanEdit>
      )}
    </Section>
  );
}

function MoveOut({ lease }: { lease: LeaseDetail }) {
  const undo = useUndoMoveOut(lease.id);
  const { moveOut } = lease;
  if (!moveOut) return null;
  const { rentThroughDate, deductions } = moveOut;
  return (
    <Section
      title="Move-out"
      action={
        !lease.archivedAt && (
          <CanEdit>
            <FormDialog
              title="Edit move-out"
              trigger={
                <Button variant="ghost" size="sm" aria-label="Edit move-out">
                  Edit
                </Button>
              }
            >
              {(close) => (
                <>
                  <MoveOutForm lease={lease} onSaved={close} />
                  <FormExtra>
                    <ConfirmDialog
                      title="Undo this move-out?"
                      description="The lease goes back to running, and the deductions and deposit return entered here are removed."
                      confirmLabel="Undo move-out"
                      onConfirm={async () => {
                        await undo.mutateAsync(undefined);
                        showToast('Move-out undone');
                        close();
                      }}
                      trigger={
                        <Button variant="ghost" className="-ml-3">
                          Undo move-out
                        </Button>
                      }
                    />
                  </FormExtra>
                </>
              )}
            </FormDialog>
          </CanEdit>
        )
      }
    >
      <Details
        items={[
          { label: 'Moved out', value: formatDate(moveOut.moveOutDate) },
          {
            label: 'Rent charged through',
            value: formatDate(rentThroughDate ?? moveOut.moveOutDate),
          },
          { label: 'Deposit returned', value: formatMoney(moveOut.depositReturnedCents) },
          {
            label: 'Deductions',
            value:
              deductions
                .map(({ reason, amountCents }) => `${reason}: ${formatMoney(amountCents)}`)
                .join('\n') || 'None',
          },
        ]}
      />
    </Section>
  );
}

export function LeasePage() {
  const { leaseId = '' } = useParams();
  const query = useLease(leaseId);
  const lease = query.data;

  if (!lease) {
    return (
      <>
        <PageHeader title="Lease" back={{ to: '/properties', label: 'Properties' }} />
        <QueryStatus query={query} loading="Loading lease…" />
      </>
    );
  }
  const isArchived = Boolean(lease.archivedAt);
  const isLatest = lease.tenancy.at(-1)?.id === lease.id;
  const otherLeases = lease.tenancy.filter(({ id }) => id !== lease.id).toReversed();
  return (
    <>
      <PageHeader
        title={formatHome(lease)}
        subtitle={formatNames(lease.tenants)}
        back={{ to: `/properties/${lease.propertyId}/leases`, label: 'Property leases' }}
        status={
          isArchived ? (
            <StatusBadge tone="neutral">Archived</StatusBadge>
          ) : (
            <LeaseBadge status={lease.status} />
          )
        }
        action={
          <CanEdit>
            {!isArchived && (
              <FormDialog
                title="Edit lease"
                description="Changes apply to the whole lease, including rent already charged. To raise the rent from a certain date, renew the lease instead."
                trigger={<Button variant="outline">Edit</Button>}
              >
                {(close) => <EditLeaseForm lease={lease} onSaved={close} />}
              </FormDialog>
            )}
            {(isLatest || isArchived) && (
              <ArchiveMenu
                path={`/leases/${lease.id}`}
                refresh={leaseRefreshKeys}
                archived={isArchived}
                what="lease"
              />
            )}
          </CanEdit>
        }
      />
      <div className="grid gap-6 md:gap-8">
        <LeaseNotice lease={lease} />
        {!isArchived && <Balance lease={lease} />}
        <DetailLayout
          aside={
            <>
              <Terms lease={lease} isLatest={isLatest} />
              <MoveOut lease={lease} />
            </>
          }
        >
          {!isArchived && (
            <Section title="Rent ledger">
              <Ledger lease={lease} />
            </Section>
          )}
          {otherLeases.length > 0 && (
            <Section title="Other leases with these tenants">
              <LeaseList label="Other leases" leases={otherLeases} by="dates" />
            </Section>
          )}
        </DetailLayout>
      </div>
    </>
  );
}
