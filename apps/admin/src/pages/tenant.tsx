import { useParams } from 'react-router';
import { ArchiveMenu } from '@/components/archive-button';
import { DetailLayout, Details, Section } from '@/components/details';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { LeaseList } from '@/features/leases/lease-list';
import { useLeases, useRent } from '@/features/leases/use-leases';
import { RentTable } from '@/features/rent/rent-table';
import { TenantForm } from '@/features/tenants/tenant-form';
import { useTenants } from '@/features/tenants/use-tenants';
import { PageHeader } from '@/layout/page-header';
import { contactLink } from '@/lib/contact-link';
import { tenantsKey } from '@/lib/query-client';

const back = { to: '/tenants', label: 'Tenants' };

export function TenantPage() {
  const { tenantId } = useParams();
  const tenants = useTenants();
  const leases = useLeases();
  const { data: rent } = useRent();
  const tenant = tenants.data?.find(({ id }) => id === tenantId);

  if (!tenant) {
    return (
      <>
        <PageHeader title="Tenant" back={back} />
        <QueryStatus query={tenants} loading="Loading tenant…" />
        {tenants.data && <EmptyState title="This tenant doesn't exist" />}
      </>
    );
  }

  const isArchived = Boolean(tenant.archivedAt);
  const theirs = leases.data?.filter(
    (lease) => !lease.archivedAt && lease.tenantIds.includes(tenant.id),
  );
  const balances = rent?.rows.filter(({ lease }) => lease.tenantIds.includes(tenant.id)) ?? [];
  return (
    <>
      <PageHeader
        title={tenant.name}
        status={isArchived && <StatusBadge tone="neutral">Archived</StatusBadge>}
        back={back}
        action={
          <CanEdit>
            {!isArchived && (
              <FormDialog title="Edit tenant" trigger={<Button variant="outline">Edit</Button>}>
                {(close) => <TenantForm tenant={tenant} onSaved={close} />}
              </FormDialog>
            )}
            <ArchiveMenu
              path={`/tenants/${tenant.id}`}
              refresh={[tenantsKey]}
              archived={isArchived}
              what="tenant"
            />
          </CanEdit>
        }
      />
      <DetailLayout
        aside={
          <Section title="Contact">
            <Details
              items={[
                { label: 'Phone', value: contactLink('tel', tenant.phone) },
                { label: 'Email', value: contactLink('mailto', tenant.email) },
                { label: 'Notes', value: tenant.notes },
              ]}
            />
          </Section>
        }
      >
        {balances.length > 0 && (
          <Section title="Rent">
            <RentTable label="Rent" rows={balances} />
          </Section>
        )}
        <Section title="Leases">
          <QueryStatus query={leases} loading="Loading leases…" />
          {theirs?.length === 0 && (
            <EmptyState title="No leases yet">Add one from the property's Leases tab.</EmptyState>
          )}
          {theirs && theirs.length > 0 && <LeaseList label="Leases" leases={theirs} by="home" />}
        </Section>
      </DetailLayout>
    </>
  );
}
