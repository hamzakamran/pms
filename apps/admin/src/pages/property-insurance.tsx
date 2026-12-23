import {
  daysUntil,
  INSURANCE_TYPE_LABELS,
  MAX_REMINDER_DAYS,
  type Policy,
  todayIn,
} from '@pms/shared';
import { ArchiveButton } from '@/components/archive-button';
import { ArchivedList, FoldedList } from '@/components/archived-list';
import { Details } from '@/components/details';
import { EmptyState } from '@/components/empty-state';
import { FormDialog, FormExtra } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { PolicyForm } from '@/features/insurance/policy-form';
import { insuranceKey, useInsurance } from '@/features/insurance/use-insurance';
import { formatDate, formatMoney } from '@/lib/format';
import { TabToolbar, useTabProperty } from './property';

function PolicyBadge({ policy: { status, replaced, endDate } }: { policy: Policy }) {
  if (status === 'upcoming') return <StatusBadge tone="neutral">Upcoming</StatusBadge>;
  if (status === 'expired') {
    return <StatusBadge tone={replaced ? 'neutral' : 'bad'}>Expired</StatusBadge>;
  }
  if (!replaced && daysUntil(endDate, todayIn()) <= MAX_REMINDER_DAYS) {
    return <StatusBadge tone="warning">Expires soon</StatusBadge>;
  }
  return <StatusBadge tone="good">Active</StatusBadge>;
}

const money = (cents: number | undefined) => (cents === undefined ? undefined : formatMoney(cents));

function PolicyCard({ policy }: { policy: Policy }) {
  const title = `${INSURANCE_TYPE_LABELS[policy.type]}, ${policy.insurer}`;
  const archive = { path: `/insurance/${policy.id}`, refresh: [insuranceKey], what: 'policy' };
  return (
    <article className="surface">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b py-2.5 pr-2.5 pl-4 md:pl-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="type-heading">{title}</h2>
          <PolicyBadge policy={policy} />
        </div>
        <CanEdit>
          {policy.archivedAt ? (
            <ArchiveButton {...archive} archived name={title} />
          ) : (
            <div className="flex gap-1 max-md:-ml-3">
              {!policy.replaced && (
                <FormDialog
                  title="Renew policy"
                  description="This adds the next policy and keeps the current one as history."
                  trigger={
                    <Button variant="ghost" size="sm" aria-label={`Renew ${title}`}>
                      Renew policy
                    </Button>
                  }
                >
                  {(close) => (
                    <PolicyForm
                      propertyId={policy.propertyId}
                      policy={policy}
                      renew
                      onSaved={close}
                    />
                  )}
                </FormDialog>
              )}
              <FormDialog
                title="Edit policy"
                trigger={
                  <Button variant="ghost" size="sm" aria-label={`Edit ${title}`}>
                    Edit
                  </Button>
                }
              >
                {(close) => (
                  <>
                    <PolicyForm propertyId={policy.propertyId} policy={policy} onSaved={close} />
                    <FormExtra>
                      <ArchiveButton {...archive} archived={false} onDone={close} />
                    </FormExtra>
                  </>
                )}
              </FormDialog>
            </div>
          )}
        </CanEdit>
      </header>
      <Details
        layout="grid"
        items={[
          { label: 'Policy number', value: policy.policyNumber },
          { label: 'Start date', value: formatDate(policy.startDate) },
          { label: 'End date', value: formatDate(policy.endDate) },
          { label: 'Coverage', value: money(policy.coverageCents) },
          { label: 'Deductible', value: money(policy.deductibleCents) },
          { label: 'Yearly premium', value: money(policy.annualPremiumCents) },
          { label: 'Agent', value: policy.agentContact },
        ]}
      />
    </article>
  );
}

export function PropertyInsurance() {
  const property = useTabProperty();
  const query = useInsurance();
  const policies = query.data?.filter((policy) => policy.propertyId === property.id);
  const active = policies?.filter((policy) => !policy.archivedAt);
  const archived = policies?.filter((policy) => policy.archivedAt) ?? [];
  // An expired policy that was replaced is history; one that wasn't still needs attention.
  const isPast = ({ status, replaced }: Policy) => status === 'expired' && replaced;
  const past = active?.filter(isPast) ?? [];

  const current = active?.filter((policy) => !isPast(policy)) ?? [];

  return (
    <>
      {!property.archivedAt && (
        <CanEdit>
          <TabToolbar>
            <FormDialog title="Add policy" trigger={<Button>Add policy</Button>}>
              {(close) => <PolicyForm propertyId={property.id} onSaved={close} />}
            </FormDialog>
          </TabToolbar>
        </CanEdit>
      )}
      <QueryStatus query={query} loading="Loading insurance…" />
      <div className="grid gap-4">
        {active?.length === 0 && (
          <EmptyState title="No insurance yet">
            Add the policy to be reminded before it expires.
          </EmptyState>
        )}
        {current.map((policy) => (
          <PolicyCard key={policy.id} policy={policy} />
        ))}
        <FoldedList label="Past policies" count={past.length}>
          <div className="grid gap-4">
            {past.map((policy) => (
              <PolicyCard key={policy.id} policy={policy} />
            ))}
          </div>
        </FoldedList>
        <ArchivedList count={archived.length}>
          <div className="grid gap-4">
            {archived.map((policy) => (
              <PolicyCard key={policy.id} policy={policy} />
            ))}
          </div>
        </ArchivedList>
      </div>
    </>
  );
}
