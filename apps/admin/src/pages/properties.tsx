import type { Property } from '@pms/shared';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArchivedList } from '@/components/archived-list';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { SearchField } from '@/components/search-field';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { useOwners } from '@/features/owners/use-owners';
import { NewPropertyForm } from '@/features/properties/property-form';
import { PropertyList } from '@/features/properties/property-list';
import { useProperties } from '@/features/properties/use-properties';
import { PageHeader } from '@/layout/page-header';
import { formatCity, formatStreet } from '@/lib/format';
import { matchesSearch } from '@/lib/search';

const matches = ({ address, nickname, ownerName }: Property, search: string) =>
  matchesSearch(search, [formatStreet(address), formatCity(address), nickname, ownerName]);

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
        subtitle="Occupancy and rent across the portfolio"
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
          <EmptyState
            title="Add an owner first"
            action={
              <Button asChild>
                <Link to="/owners">Go to owners</Link>
              </Button>
            }
          >
            Every property belongs to an owner, so start with the LLC or person that owns it.
          </EmptyState>
        ) : (
          <EmptyState title="No properties yet">
            Add one to start keeping its leases, rent and repairs.
          </EmptyState>
        ))}
      <div className="grid gap-4">
        {active && active.length > 0 && (
          <SearchField
            label="Search properties"
            placeholder="Search by address, nickname or owner"
            value={search}
            onChange={setSearch}
          />
        )}
        {found && found.length > 0 && <PropertyList label="Properties" properties={found} />}
        {active && active.length > 0 && found?.length === 0 && (
          <EmptyState title={`No properties match “${search}”`} />
        )}
        <ArchivedList count={archived.length}>
          <PropertyList label="Archived properties" properties={archived} />
        </ArchivedList>
      </div>
    </>
  );
}
