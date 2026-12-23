import { PROPERTY_TYPE_LABELS, type PropertyDetail, type Unit } from '@pms/shared';
import { Link } from 'react-router';
import { ArchiveButton } from '@/components/archive-button';
import { ArchivedList } from '@/components/archived-list';
import { Details, Section } from '@/components/details';
import { FormDialog } from '@/components/form-dialog';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { UnitOccupancy } from '@/features/leases/unit-occupancy';
import { UnitForm } from '@/features/properties/unit-form';
import { propertyRefreshKeys } from '@/features/properties/use-properties';
import { formatDate, formatMoney, plural } from '@/lib/format';
import { useTabProperty } from './property';

function describeSize({ bedrooms, bathrooms, squareFeet }: Unit) {
  const parts = [
    bedrooms !== undefined && plural(bedrooms, 'bed'),
    bathrooms !== undefined && plural(bathrooms, 'bath'),
    squareFeet !== undefined && `${squareFeet.toLocaleString('en-US')} sq ft`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : undefined;
}

function UnitRow({ property, unit }: { property: PropertyDetail; unit: Unit }) {
  const archive = {
    path: `/properties/${property.id}/units/${unit.id}`,
    refresh: propertyRefreshKeys,
    what: 'unit',
  };
  return (
    <li className="flex items-center justify-between gap-4 p-4">
      <div className="min-w-0">
        <p className="font-medium">{unit.label}</p>
        <p className="text-sm text-muted-foreground">{describeSize(unit) ?? 'No size added'}</p>
        {!unit.archivedAt && <UnitOccupancy unitId={unit.id} />}
      </div>
      <CanEdit>
        {unit.archivedAt ? (
          <ArchiveButton {...archive} archived name={unit.label} />
        ) : (
          <FormDialog
            title={`Edit ${unit.label}`}
            trigger={
              <Button variant="outline" aria-label={`Edit ${unit.label}`}>
                Edit
              </Button>
            }
          >
            {(close) => (
              <>
                <UnitForm propertyId={property.id} unit={unit} showLabel onSaved={close} />
                <ArchiveButton {...archive} archived={false} onDone={close} />
              </>
            )}
          </FormDialog>
        )}
      </CanEdit>
    </li>
  );
}

function Units({ property }: { property: PropertyDetail }) {
  const active = property.units.filter((unit) => !unit.archivedAt);
  const archived = property.units.filter((unit) => unit.archivedAt);
  return (
    <Section
      title="Units"
      action={
        <CanEdit>
          <FormDialog title="Add unit" trigger={<Button variant="outline">Add unit</Button>}>
            {(close) => <UnitForm propertyId={property.id} showLabel onSaved={close} />}
          </FormDialog>
        </CanEdit>
      }
    >
      <ul className="divide-y rounded-lg border bg-card">
        {active.map((unit) => (
          <UnitRow key={unit.id} property={property} unit={unit} />
        ))}
      </ul>
      <ArchivedList count={archived.length}>
        <ul className="divide-y rounded-lg border bg-card">
          {archived.map((unit) => (
            <UnitRow key={unit.id} property={property} unit={unit} />
          ))}
        </ul>
      </ArchivedList>
    </Section>
  );
}

function SingleHome({ property }: { property: PropertyDetail }) {
  const unit = property.units.find((candidate) => !candidate.archivedAt);
  if (!unit) return null;
  return (
    <>
      <Section title="Lease">
        <div className="rounded-lg border bg-card p-4">
          <UnitOccupancy unitId={unit.id} />
        </div>
      </Section>
      <Section
        title="Home"
        action={
          <CanEdit>
            <FormDialog
              title="Edit home size"
              trigger={
                <Button variant="outline" aria-label="Edit home size">
                  Edit
                </Button>
              }
            >
              {(close) => (
                <UnitForm propertyId={property.id} unit={unit} showLabel={false} onSaved={close} />
              )}
            </FormDialog>
          </CanEdit>
        }
      >
        <Details
          items={[
            { label: 'Bedrooms', value: unit.bedrooms },
            { label: 'Bathrooms', value: unit.bathrooms },
            { label: 'Square feet', value: unit.squareFeet?.toLocaleString('en-US') },
          ]}
        />
      </Section>
    </>
  );
}

export function PropertyOverview() {
  const property = useTabProperty();
  const { purchaseDate, purchasePriceCents } = property;
  return (
    <div className="grid gap-8">
      <Details
        items={[
          {
            label: 'Owner',
            value: (
              <Link to={`/owners/${property.ownerId}`} className="underline underline-offset-4">
                {property.ownerName}
              </Link>
            ),
          },
          { label: 'Type', value: PROPERTY_TYPE_LABELS[property.type] },
          { label: 'Nickname', value: property.nickname },
          { label: 'Purchase date', value: purchaseDate && formatDate(purchaseDate) },
          {
            label: 'Purchase price',
            value: purchasePriceCents === undefined ? undefined : formatMoney(purchasePriceCents),
          },
          { label: 'Year built', value: property.yearBuilt },
          { label: 'Notes', value: property.notes },
        ]}
      />
      {property.type === 'single_family' ? (
        <SingleHome property={property} />
      ) : (
        <Units property={property} />
      )}
      <CanEdit>
        <ArchiveButton
          path={`/properties/${property.id}`}
          refresh={propertyRefreshKeys}
          archived={Boolean(property.archivedAt)}
          what="property"
        />
      </CanEdit>
    </div>
  );
}
