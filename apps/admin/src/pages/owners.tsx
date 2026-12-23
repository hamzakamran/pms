import type { Owner } from '@pms/shared';
import { Link, useNavigate } from 'react-router';
import { ArchivedList } from '@/components/archived-list';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { OwnerForm } from '@/features/owners/owner-form';
import { useOwners } from '@/features/owners/use-owners';
import { PageHeader } from '@/layout/page-header';
import { describeOwner, plural } from '@/lib/format';

function OwnerList({ owners }: { owners: Owner[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {owners.map((owner) => (
        <li key={owner.id}>
          <Link
            to={`/owners/${owner.id}`}
            className="grid gap-1 p-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[2fr_1fr_9rem] md:items-center md:gap-6"
          >
            <span className="font-medium">{owner.name}</span>
            <span className="text-sm text-muted-foreground">{describeOwner(owner)}</span>
            <span className="text-sm text-muted-foreground">
              {plural(owner.propertyCount, 'property', 'properties')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OwnersPage() {
  const navigate = useNavigate();
  const query = useOwners();
  const active = query.data?.filter((owner) => !owner.archivedAt);
  const archived = query.data?.filter((owner) => owner.archivedAt) ?? [];
  return (
    <>
      <PageHeader
        title="Owners"
        action={
          <CanEdit>
            <FormDialog title="Add owner" trigger={<Button>Add owner</Button>}>
              {() => <OwnerForm onSaved={(owner) => navigate(`/owners/${owner.id}`)} />}
            </FormDialog>
          </CanEdit>
        }
      />
      <QueryStatus query={query} loading="Loading owners…" />
      {active?.length === 0 && (
        <p className="text-muted-foreground">
          No owners yet. Add the LLC or person that owns your first property.
        </p>
      )}
      {active && active.length > 0 && <OwnerList owners={active} />}
      <ArchivedList count={archived.length}>
        <OwnerList owners={archived} />
      </ArchivedList>
    </>
  );
}
