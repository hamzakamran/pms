import type { Owner } from '@pms/shared';
import { useNavigate } from 'react-router';
import { ArchivedList } from '@/components/archived-list';
import { type Column, DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { OwnerForm } from '@/features/owners/owner-form';
import { useOwners } from '@/features/owners/use-owners';
import { PageHeader } from '@/layout/page-header';
import { describeOwner, formatDate, plural } from '@/lib/format';

const columns: Column<Owner>[] = [
  {
    key: 'name',
    header: 'Name',
    phone: 'title',
    sort: ({ name }) => name,
    cell: ({ name }) => name,
  },
  {
    key: 'type',
    header: 'Type',
    phone: 'meta',
    width: 'md:w-44',
    sort: describeOwner,
    cell: describeOwner,
  },
  {
    key: 'filing',
    header: 'Next annual filing',
    phone: 'hidden',
    needs: 'medium',
    width: 'md:w-40',
    sort: ({ nextFilingDate }) => nextFilingDate,
    cell: ({ type, nextFilingDate }) =>
      nextFilingDate ? (
        formatDate(nextFilingDate)
      ) : (
        <span className="text-muted-foreground">{type === 'llc' ? 'Not added' : 'Not needed'}</span>
      ),
  },
  {
    key: 'properties',
    header: 'Properties',
    phone: 'side',
    align: 'right',
    width: 'md:w-28',
    sort: ({ propertyCount }) => propertyCount,
    cell: ({ propertyCount }) => (
      <>
        <span className="md:hidden">{plural(propertyCount, 'property', 'properties')}</span>
        <span className="max-md:hidden">{propertyCount}</span>
      </>
    ),
  },
];

const OwnerList = ({ label, owners }: { label: string; owners: Owner[] }) => (
  <DataTable
    label={label}
    columns={columns}
    rows={owners}
    rowKey={({ id }) => id}
    rowLink={({ id }) => `/owners/${id}`}
  />
);

export function OwnersPage() {
  const navigate = useNavigate();
  const query = useOwners();
  const active = query.data?.filter((owner) => !owner.archivedAt);
  const archived = query.data?.filter((owner) => owner.archivedAt) ?? [];
  return (
    <>
      <PageHeader
        title="Owners"
        subtitle="The LLCs and people whose properties you manage"
        action={
          <CanEdit>
            <FormDialog title="Add owner" trigger={<Button>Add owner</Button>}>
              {() => <OwnerForm onSaved={(owner) => navigate(`/owners/${owner.id}`)} />}
            </FormDialog>
          </CanEdit>
        }
      />
      <QueryStatus query={query} loading="Loading owners…" />
      <div className="grid gap-4">
        {active?.length === 0 && (
          <EmptyState title="No owners yet">
            Add the LLC or person that owns your first property.
          </EmptyState>
        )}
        {active && active.length > 0 && <OwnerList label="Owners" owners={active} />}
        <ArchivedList count={archived.length}>
          <OwnerList label="Archived owners" owners={archived} />
        </ArchivedList>
      </div>
    </>
  );
}
