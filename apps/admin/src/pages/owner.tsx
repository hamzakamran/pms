import type { Owner } from '@pms/shared';
import { useNavigate, useParams } from 'react-router';
import { ArchiveButton } from '@/components/archive-button';
import { Details, Section } from '@/components/details';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { OwnerForm } from '@/features/owners/owner-form';
import { useOwners } from '@/features/owners/use-owners';
import { NewPropertyForm } from '@/features/properties/property-form';
import { PropertyList } from '@/features/properties/property-list';
import { useProperties } from '@/features/properties/use-properties';
import { PageHeader } from '@/layout/page-header';
import { describeOwner, formatDate } from '@/lib/format';
import { ownersKey } from '@/lib/query-client';

const back = { to: '/owners', label: 'Owners' };

const link = (scheme: 'mailto' | 'tel', value: string | undefined) =>
  value && (
    <a href={`${scheme}:${value}`} className="underline underline-offset-4">
      {value}
    </a>
  );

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
        { label: 'Email', value: link('mailto', owner.email) },
        { label: 'Phone', value: link('tel', owner.phone) },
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
        {owners.data && <p>This owner doesn't exist.</p>}
      </>
    );
  }

  const owned = properties.data?.filter(
    (property) => property.ownerId === owner.id && !property.archivedAt,
  );
  return (
    <>
      <PageHeader
        title={owner.name}
        subtitle={`${describeOwner(owner)}${owner.archivedAt ? ', archived' : ''}`}
        back={back}
        action={
          !owner.archivedAt && (
            <CanEdit>
              <FormDialog title="Edit owner" trigger={<Button variant="outline">Edit</Button>}>
                {(close) => <OwnerForm owner={owner} onSaved={close} />}
              </FormDialog>
            </CanEdit>
          )
        }
      />
      <div className="grid gap-8">
        <OwnerDetails owner={owner} />
        <Section
          title="Properties"
          action={
            !owner.archivedAt && (
              <CanEdit>
                <FormDialog
                  title="Add property"
                  trigger={<Button variant="outline">Add property</Button>}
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
          {owned?.length === 0 && <p className="text-muted-foreground">No properties yet.</p>}
          {owned && owned.length > 0 && <PropertyList properties={owned} />}
        </Section>
        <CanEdit>
          <ArchiveButton
            path={`/owners/${owner.id}`}
            refresh={[ownersKey]}
            archived={Boolean(owner.archivedAt)}
            what="owner"
          />
        </CanEdit>
      </div>
    </>
  );
}
