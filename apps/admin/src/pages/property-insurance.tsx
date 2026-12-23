import {
  daysUntil,
  INSURANCE_TYPE_LABELS,
  MAX_REMINDER_DAYS,
  type Policy,
  todayIn,
} from '@pms/shared';
import { ArchiveButton } from '@/components/archive-button';
import { ArchivedList } from '@/components/archived-list';
import { Details, Section } from '@/components/details';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { PolicyForm } from '@/features/insurance/policy-form';
import { insuranceKey, useInsurance } from '@/features/insurance/use-insurance';
import { formatDate, formatMoney } from '@/lib/format';
import { useTabProperty } from './property';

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
    <Section title={title} action={<PolicyBadge policy={policy} />}>
      <Details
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
      <CanEdit>
        {policy.archivedAt ? (
          <ArchiveButton {...archive} archived name={title} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {!policy.replaced && (
              <FormDialog
                title="Renew policy"
                description="This adds the next policy and keeps the current one as history."
                trigger={
                  <Button variant="outline" aria-label={`Renew ${title}`}>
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
                <Button variant="outline" aria-label={`Edit ${title}`}>
                  Edit
                </Button>
              }
            >
              {(close) => (
                <>
                  <PolicyForm propertyId={policy.propertyId} policy={policy} onSaved={close} />
                  <ArchiveButton {...archive} archived={false} onDone={close} />
                </>
              )}
            </FormDialog>
          </div>
        )}
      </CanEdit>
    </Section>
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

  return (
    <div className="grid gap-8">
      {!property.archivedAt && (
        <CanEdit>
          <FormDialog
            title="Add policy"
            trigger={<Button className="justify-self-start">Add policy</Button>}
          >
            {(close) => <PolicyForm propertyId={property.id} onSaved={close} />}
          </FormDialog>
        </CanEdit>
      )}
      <QueryStatus query={query} loading="Loading insurance…" />
      {active?.length === 0 && (
        <p className="text-muted-foreground">
          No insurance yet. Add the policy to be reminded before it expires.
        </p>
      )}
      {active
        ?.filter((policy) => !isPast(policy))
        .map((policy) => (
          <PolicyCard key={policy.id} policy={policy} />
        ))}
      {past.length > 0 && (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground">
            Past policies ({past.length})
          </summary>
          <div className="grid gap-8">
            {past.map((policy) => (
              <PolicyCard key={policy.id} policy={policy} />
            ))}
          </div>
        </details>
      )}
      <ArchivedList count={archived.length}>
        <div className="grid gap-8">
          {archived.map((policy) => (
            <PolicyCard key={policy.id} policy={policy} />
          ))}
        </div>
      </ArchivedList>
    </div>
  );
}
