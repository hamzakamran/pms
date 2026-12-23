import { isOpen, type Lease, type RentRow, type Tenant } from '@pms/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ArchivedList } from '@/components/archived-list';
import { CellNote, type Column, DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { SearchField } from '@/components/search-field';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { LeaseBadge } from '@/features/leases/lease-badge';
import { useLeases, useRent } from '@/features/leases/use-leases';
import { TenantForm } from '@/features/tenants/tenant-form';
import { useTenants } from '@/features/tenants/use-tenants';
import { PageHeader } from '@/layout/page-header';
import { contactLink } from '@/lib/contact-link';
import { formatAmount, formatHome, formatMoney, formatPhone } from '@/lib/format';
import { matchesSearch } from '@/lib/search';

/** The home a tenant is in, or moving to. Leases are newest first, so the last open one is current. */
const findHome = (tenant: Tenant, leases: Lease[]) =>
  leases.findLast(
    (lease) => !lease.archivedAt && isOpen(lease.status) && lease.tenantIds.includes(tenant.id),
  );

type Row = {
  tenant: Tenant;
  /** False until leases have loaded. */
  ready: boolean;
  home?: Lease;
  owedCents?: number;
};

const toRow = (tenant: Tenant, leases?: Lease[], rent?: RentRow[]): Row => {
  // Someone who moved out can still owe money, so the balance isn't tied to the current home.
  const balances = rent?.filter(({ lease }) => lease.tenantIds.includes(tenant.id));
  return {
    tenant,
    ready: leases !== undefined,
    home: leases && findHome(tenant, leases),
    owedCents: balances?.reduce((sum, { balanceCents }) => sum + Math.max(0, balanceCents), 0),
  };
};

const columns: Column<Row>[] = [
  {
    key: 'name',
    header: 'Name',
    phone: 'title',
    sort: ({ tenant }) => tenant.name,
    cell: ({ tenant }) => tenant.name,
  },
  {
    key: 'home',
    header: 'Home',
    phone: 'meta',
    width: 'md:w-[36%]',
    sort: ({ home }) => home && formatHome(home),
    cell: ({ ready, home }) =>
      ready &&
      (home ? formatHome(home) : <span className="text-muted-foreground">No current lease</span>),
  },
  {
    key: 'lease',
    header: 'Lease',
    phone: 'aside',
    needs: 'medium',
    width: 'md:w-32',
    sort: ({ home }) => home?.status,
    cell: ({ home }) => home && <LeaseBadge status={home.status} />,
  },
  {
    key: 'contact',
    header: 'Contact',
    phone: 'hidden',
    width: 'md:w-48 lg:w-56',
    interactive: true,
    cell: ({ tenant: { phone, email } }) => (
      <>
        {phone && <a href={`tel:${phone}`}>{formatPhone(phone)}</a>}
        {email &&
          (phone ? (
            <CellNote className="truncate">{contactLink('mailto', email)}</CellNote>
          ) : (
            contactLink('mailto', email)
          ))}
        {!phone && !email && <span className="text-muted-foreground">Not added</span>}
      </>
    ),
  },
  {
    key: 'owed',
    header: 'Owed',
    phone: 'side',
    align: 'right',
    width: 'md:w-24 lg:w-28',
    sort: ({ owedCents }) => owedCents,
    cell: ({ owedCents }) =>
      owedCents === undefined ? null : owedCents > 0 ? (
        <>
          <span className="md:hidden">{formatMoney(owedCents)} owed</span>
          <span className="font-medium max-md:hidden">{formatAmount(owedCents)}</span>
        </>
      ) : (
        <span className="text-muted-foreground max-md:hidden">{formatAmount(0)}</span>
      ),
  },
];

const TenantList = ({ label, rows }: { label: string; rows: Row[] }) => (
  <DataTable
    label={label}
    columns={columns}
    rows={rows}
    rowKey={({ tenant }) => tenant.id}
    rowLink={({ tenant }) => `/tenants/${tenant.id}`}
  />
);

export function TenantsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const query = useTenants();
  const { data: leases } = useLeases();
  const { data: rent } = useRent();
  const rows = query.data?.map((tenant) => toRow(tenant, leases, rent?.rows));
  const active = rows?.filter(({ tenant }) => !tenant.archivedAt);
  const archived = rows?.filter(({ tenant }) => tenant.archivedAt) ?? [];
  const found = active?.filter(({ tenant, home }) =>
    matchesSearch(search, [
      tenant.name,
      tenant.phone,
      tenant.phone && formatPhone(tenant.phone),
      tenant.email,
      home && formatHome(home),
    ]),
  );

  return (
    <>
      <PageHeader
        title="Tenants"
        subtitle="Everyone on a lease, where they live and what they owe"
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
        <EmptyState title="No tenants yet">
          Add them here, or while adding a lease on a property's Leases tab.
        </EmptyState>
      )}
      <div className="grid gap-4">
        {active && active.length > 0 && (
          <SearchField
            label="Search tenants"
            placeholder="Search by name, contact or address"
            value={search}
            onChange={setSearch}
          />
        )}
        {found && found.length > 0 && <TenantList label="Tenants" rows={found} />}
        {active && active.length > 0 && found?.length === 0 && (
          <EmptyState title={`No tenants match “${search}”`} />
        )}
        <ArchivedList count={archived.length}>
          <TenantList label="Archived tenants" rows={archived} />
        </ArchivedList>
      </div>
    </>
  );
}
