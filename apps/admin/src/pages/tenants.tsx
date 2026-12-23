import { isOpen, type Lease, type Tenant } from '@pms/shared';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArchivedList } from '@/components/archived-list';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CanEdit } from '@/features/auth/can-edit';
import { useLeases } from '@/features/leases/use-leases';
import { TenantForm } from '@/features/tenants/tenant-form';
import { useTenants } from '@/features/tenants/use-tenants';
import { PageHeader } from '@/layout/page-header';
import { formatHome } from '@/lib/format';

/** The home a tenant is in, or moving to. Leases are newest first, so the last open one is current. */
const findHome = (tenant: Tenant, leases: Lease[]) =>
  leases.findLast(
    (lease) => !lease.archivedAt && isOpen(lease.status) && lease.tenantIds.includes(tenant.id),
  );

function TenantList({ tenants, leases }: { tenants: Tenant[]; leases: Lease[] | undefined }) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {tenants.map((tenant) => {
        const home = leases && findHome(tenant, leases);
        return (
          <li key={tenant.id}>
            <Link
              to={`/tenants/${tenant.id}`}
              className="grid gap-1 p-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[1fr_1fr_12rem] md:items-center md:gap-6"
            >
              <span className="font-medium">{tenant.name}</span>
              <span className="text-sm text-muted-foreground">
                {leases && (home ? formatHome(home) : 'No current lease')}
              </span>
              <span className="text-sm text-muted-foreground">{tenant.phone ?? tenant.email}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function TenantsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const query = useTenants();
  const { data: leases } = useLeases();
  const active = query.data?.filter((tenant) => !tenant.archivedAt);
  const archived = query.data?.filter((tenant) => tenant.archivedAt) ?? [];
  const words = search.toLowerCase().split(/\s+/);
  const found = active?.filter((tenant) => {
    const home = leases && findHome(tenant, leases);
    const text = [tenant.name, tenant.phone, tenant.email, home && formatHome(home)]
      .join(' ')
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <>
      <PageHeader
        title="Tenants"
        action={
          <CanEdit>
            <FormDialog title="Add tenant" trigger={<Button>Add tenant</Button>}>
              {() => <TenantForm onSaved={(tenant) => navigate(`/tenants/${tenant.id}`)} />}
            </FormDialog>
          </CanEdit>
        }
      />
      <QueryStatus query={query} loading="Loading tenants…" />
      {active?.length === 0 && (
        <p className="text-muted-foreground">
          No tenants yet. Add them here, or while adding a lease on a property's Leases tab.
        </p>
      )}
      {active && active.length > 0 && (
        <Input
          type="search"
          aria-label="Search tenants"
          placeholder="Search by name, phone, email or address"
          className="mb-4 md:max-w-sm"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      )}
      {found && found.length > 0 && <TenantList tenants={found} leases={leases} />}
      {active && active.length > 0 && found?.length === 0 && (
        <p className="text-muted-foreground">No tenants match “{search}”.</p>
      )}
      <ArchivedList count={archived.length}>
        <TenantList tenants={archived} leases={leases} />
      </ArchivedList>
    </>
  );
}
