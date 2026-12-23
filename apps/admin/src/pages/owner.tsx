import type { Owner } from '@pms/shared';
import { useNavigate, useParams } from 'react-router';
import { ArchiveMenu } from '@/components/archive-button';
import { DetailLayout, Details, Section } from '@/components/details';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { OwnerForm } from '@/features/owners/owner-form';
import { useOwners } from '@/features/owners/use-owners';
import { PortfolioStats } from '@/features/properties/portfolio-stats';
import { NewPropertyForm } from '@/features/properties/property-form';
import { PropertyList } from '@/features/properties/property-list';
import { useProperties } from '@/features/properties/use-properties';
import { PageHeader } from '@/layout/page-header';
import { contactLink } from '@/lib/contact-link';
import { describeOwner, formatDate } from '@/lib/format';
import { ownersKey } from '@/lib/query-client';

const back = { to: '/owners', label: 'Owners' };

function OwnerDetails({ owner }: { owner: Owner }) {
  const llcItems = [
    { label: 'EIN', value: owner.ein },
    { label: 'State formed in', value: owner.formationState },
    { label: 'Date formed', value: owner.formationDate && formatDate(owner.formationDate) },
    { label: 'Registered agent', value: owner.registeredAgent },
    {
      label: 'Next annual filing due',
      value: owner.nextFilingDate && formatDate(owner.nextFilingDate),
    },
  ];
  return (
    <Details
      items={[
        ...(owner.type === 'llc' ? llcItems : []),
        { label: 'Email', value: contactLink('mailto', owner.email) },
        { label: 'Phone', value: contactLink('tel', owner.phone) },
        { label: 'Mailing address', value: owner.mailingAddress },
        { label: 'Notes', value: owner.notes },
      ]}
    />
  );
}

export function OwnerPage() {
  const { ownerId } = useParams();
  const navigate = useNavigate();
  const owners = useOwners();
  const properties = useProperties();
  const owner = owners.data?.find(({ id }) => id === ownerId);

  if (!owner) {
    return (
      <>
        <PageHeader title="Owner" back={back} />
        <QueryStatus query={owners} loading="Loading owner…" />
        {owners.data && <EmptyState title="This owner doesn't exist" />}
      </>
    );
  }

  const owned = properties.data?.filter(
    (property) => property.ownerId === owner.id && !property.archivedAt,
  );
  const isArchived = Boolean(owner.archivedAt);
  return (
    <>
      <PageHeader
        title={owner.name}
        subtitle={describeOwner(owner)}
        status={isArchived && <StatusBadge tone="neutral">Archived</StatusBadge>}
        back={back}
        action={
          <CanEdit>
            {!isArchived && (
              <FormDialog title="Edit owner" trigger={<Button variant="outline">Edit</Button>}>
                {(close) => <OwnerForm owner={owner} onSaved={close} />}
              </FormDialog>
            )}
            <ArchiveMenu
              path={`/owners/${owner.id}`}
              refresh={[ownersKey]}
              archived={isArchived}
              what="owner"
            />
          </CanEdit>
        }
      />
      <div className="grid gap-8">
        {owned && owned.length > 0 && <PortfolioStats properties={owned} />}
        <DetailLayout
          aside={
            <Section title="Owner details">
              <OwnerDetails owner={owner} />
            </Section>
          }
        >
          <Section
            title="Properties"
            action={
              !isArchived && (
                <CanEdit>
                  <FormDialog
                    title="Add property"
                    trigger={
                      <Button variant="outline" size="sm">
                        Add property
                      </Button>
                    }
                  >
                    {() => (
                      <NewPropertyForm
                        ownerId={owner.id}
                        onSaved={(property) => navigate(`/properties/${property.id}`)}
                      />
                    )}
                  </FormDialog>
                </CanEdit>
              )
            }
          >
            <QueryStatus query={properties} loading="Loading properties…" />
            {owned?.length === 0 && (
              <EmptyState title="No properties yet">
                Add the first one to track its leases and rent.
              </EmptyState>
            )}
            {owned && owned.length > 0 && (
              <PropertyList label="Properties" properties={owned} showOwner={false} />
            )}
          </Section>
        </DetailLayout>
      </div>
    </>
  );
}
