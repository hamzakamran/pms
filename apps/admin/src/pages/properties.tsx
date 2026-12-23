import type { Property } from '@pms/shared';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArchivedList } from '@/components/archived-list';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CanEdit } from '@/features/auth/can-edit';
import { useOwners } from '@/features/owners/use-owners';
import { NewPropertyForm } from '@/features/properties/property-form';
import { PropertyList } from '@/features/properties/property-list';
import { useProperties } from '@/features/properties/use-properties';
import { PageHeader } from '@/layout/page-header';
import { formatCity, formatStreet } from '@/lib/format';

function matches(property: Property, search: string) {
  const text = [
    formatStreet(property.address),
    formatCity(property.address),
    property.nickname,
    property.ownerName,
  ]
    .join(' ')
    .toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

export function PropertiesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const query = useProperties();
  const owners = useOwners();
  const hasOwner = owners.data?.some((owner) => !owner.archivedAt);

  const active = query.data?.filter((property) => !property.archivedAt);
  const archived = query.data?.filter((property) => property.archivedAt) ?? [];
  const found = active?.filter((property) => matches(property, search));

  return (
    <>
      <PageHeader
        title="Properties"
        action={
          hasOwner && (
            <CanEdit>
              <FormDialog title="Add property" trigger={<Button>Add property</Button>}>
                {() => (
                  <NewPropertyForm onSaved={(property) => navigate(`/properties/${property.id}`)} />
                )}
              </FormDialog>
            </CanEdit>
          )
        }
      />
      <QueryStatus query={query} loading="Loading properties…" />
      {active?.length === 0 &&
        (hasOwner === false ? (
          <div className="grid justify-items-start gap-4">
            <p className="text-muted-foreground">
              Every property belongs to an owner, so add the LLC or person that owns it first.
            </p>
            <Button asChild>
              <Link to="/owners">Go to owners</Link>
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground">No properties yet.</p>
        ))}
      {active && active.length > 0 && (
        <Input
          type="search"
          aria-label="Search properties"
          placeholder="Search by address, nickname or owner"
          className="mb-4 md:max-w-sm"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      )}
      {found && found.length > 0 && <PropertyList properties={found} />}
      {active && active.length > 0 && found?.length === 0 && (
        <p className="text-muted-foreground">No properties match “{search}”.</p>
      )}
      <ArchivedList count={archived.length}>
        <PropertyList properties={archived} />
      </ArchivedList>
    </>
  );
}
