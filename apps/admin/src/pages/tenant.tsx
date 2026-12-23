import { useParams } from 'react-router';
import { ArchiveButton } from '@/components/archive-button';
import { Details, Section } from '@/components/details';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { LeaseList } from '@/features/leases/lease-list';
import { useLeases } from '@/features/leases/use-leases';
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
  const tenant = tenants.data?.find(({ id }) => id === tenantId);

  if (!tenant) {
    return (
      <>
        <PageHeader title="Tenant" back={back} />
        <QueryStatus query={tenants} loading="Loading tenant…" />
        {tenants.data && <p>This tenant doesn't exist.</p>}
      </>
    );
  }

  const theirs = leases.data?.filter(
    (lease) => !lease.archivedAt && lease.tenantIds.includes(tenant.id),
  );
  return (
    <>
      <PageHeader
        title={tenant.name}
        subtitle={tenant.archivedAt ? 'Archived' : undefined}
        back={back}
        action={
          !tenant.archivedAt && (
            <CanEdit>
              <FormDialog title="Edit tenant" trigger={<Button variant="outline">Edit</Button>}>
                {(close) => <TenantForm tenant={tenant} onSaved={close} />}
              </FormDialog>
            </CanEdit>
          )
        }
      />
      <div className="grid gap-8">
        <Details
          items={[
            { label: 'Phone', value: contactLink('tel', tenant.phone) },
            { label: 'Email', value: contactLink('mailto', tenant.email) },
            { label: 'Notes', value: tenant.notes },
          ]}
        />
        <Section title="Leases">
          <QueryStatus query={leases} loading="Loading leases…" />
          {theirs?.length === 0 && (
            <p className="text-muted-foreground">
              No leases yet. Add one from the property's Leases tab.
            </p>
          )}
          {theirs && theirs.length > 0 && <LeaseList leases={theirs} by="home" />}
        </Section>
        <CanEdit>
          <ArchiveButton
            path={`/tenants/${tenant.id}`}
            refresh={[tenantsKey]}
            archived={Boolean(tenant.archivedAt)}
            what="tenant"
          />
        </CanEdit>
      </div>
    </>
  );
}
