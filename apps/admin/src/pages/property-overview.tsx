import {
  isUnfinished,
  type Lease,
  LEASE_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  type PropertyDetail,
  type Unit,
} from '@pms/shared';
import { Link } from 'react-router';
import { ArchiveButton } from '@/components/archive-button';
import { ArchivedList } from '@/components/archived-list';
import { CellNote, type Column, DataTable } from '@/components/data-table';
import { DetailLayout, Details, Section } from '@/components/details';
import { FormDialog, FormExtra } from '@/components/form-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { LeaseBadge } from '@/features/leases/lease-badge';
import { findUnitLeases, NextLease, UnitOccupancy } from '@/features/leases/unit-occupancy';
import { useLeases } from '@/features/leases/use-leases';
import { PortfolioStats } from '@/features/properties/portfolio-stats';
import { UnitForm } from '@/features/properties/unit-form';
import { propertyRefreshKeys } from '@/features/properties/use-properties';
import { useWorkOrders } from '@/features/work-orders/use-work-orders';
import { formatAmount, formatDate, formatMoney, formatNames, plural } from '@/lib/format';
import { useTabProperty } from './property';

function describeSize({ bedrooms, bathrooms, squareFeet }: Unit) {
  const parts = [
    bedrooms !== undefined && plural(bedrooms, 'bed'),
    bathrooms !== undefined && plural(bathrooms, 'bath'),
    squareFeet !== undefined && `${squareFeet.toLocaleString('en-US')}\u00a0sq\u00a0ft`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : undefined;
}

function UnitActions({ property, unit }: { property: PropertyDetail; unit: Unit }) {
  const archive = {
    path: `/properties/${property.id}/units/${unit.id}`,
    refresh: propertyRefreshKeys,
    what: 'unit',
  };
  return (
    <CanEdit>
      {unit.archivedAt ? (
        <ArchiveButton {...archive} archived name={unit.label} />
      ) : (
        <FormDialog
          title={`Edit ${unit.label}`}
          trigger={
            <Button variant="ghost" size="sm" aria-label={`Edit ${unit.label}`}>
              Edit
            </Button>
          }
        >
          {(close) => (
            <>
              <UnitForm propertyId={property.id} unit={unit} showLabel onSaved={close} />
              <FormExtra>
                <ArchiveButton {...archive} archived={false} onDone={close} />
              </FormExtra>
            </>
          )}
        </FormDialog>
      )}
    </CanEdit>
  );
}

type UnitRow = {
  unit: Unit;
  /** Undefined until leases have loaded. */
  leases?: ReturnType<typeof findUnitLeases>;
  workOrderCount: number;
};

const unitName: Column<UnitRow> = {
  key: 'unit',
  header: 'Unit',
  phone: 'title',
  sort: ({ unit }) => unit.label,
  cell: ({ unit }) => (
    <>
      <span className="font-medium">{unit.label}</span>
      <CellNote>{describeSize(unit) ?? 'No size added'}</CellNote>
    </>
  ),
};

const unitActions = (property: PropertyDetail): Column<UnitRow> => ({
  key: 'actions',
  header: 'Edit',
  hideHeader: true,
  phone: 'action',
  align: 'right',
  width: 'md:w-18',
  cell: ({ unit }) => <UnitActions property={property} unit={unit} />,
});

function describeEnd({ status, lastDay, endDate }: Lease) {
  const end = lastDay ?? endDate;
  if (!end) return 'Month to month';
  return `${status === 'past_end' ? 'Ended' : 'Until'} ${formatDate(end)}`;
}

const unitColumns = (property: PropertyDetail): Column<UnitRow>[] => [
  unitName,
  {
    key: 'tenants',
    header: 'Tenants',
    phone: 'meta',
    width: 'md:w-[30%]',
    sort: ({ leases }) => leases?.current && formatNames(leases.current.tenants),
    cell: ({ leases }) =>
      leases && (
        <>
          {leases.current && (
            <>
              <Link to={`/leases/${leases.current.id}`} className="text-link text-foreground">
                {formatNames(leases.current.tenants)}
              </Link>
              <CellNote>{describeEnd(leases.current)}</CellNote>
            </>
          )}
          {leases.next && (
            <CellNote>
              <NextLease lease={leases.next} />
            </CellNote>
          )}
        </>
      ),
  },
  {
    key: 'status',
    header: 'Status',
    phone: 'aside',
    width: 'md:w-32',
    sort: ({ leases }) =>
      leases && (leases.current ? LEASE_STATUS_LABELS[leases.current.status] : 'Vacant'),
    cell: ({ leases, workOrderCount }) => (
      <span className="grid gap-y-0.5 max-md:justify-items-end">
        {leases &&
          (leases.current ? (
            leases.current.status === 'active' ? (
              <StatusBadge tone="good">Leased</StatusBadge>
            ) : (
              <LeaseBadge status={leases.current.status} />
            )
          ) : (
            <StatusBadge tone="neutral">Vacant</StatusBadge>
          ))}
        {workOrderCount > 0 && (
          <Link
            to={`/properties/${property.id}/work-orders`}
            className="text-link type-meta text-muted-foreground"
          >
            {plural(workOrderCount, 'work order')}
          </Link>
        )}
      </span>
    ),
  },
  {
    key: 'rent',
    header: 'Monthly rent',
    phone: 'side',
    align: 'right',
    width: 'md:w-28',
    sort: ({ leases }) => leases?.current?.rentCents,
    cell: ({ leases }) => leases?.current && formatAmount(leases.current.rentCents),
  },
  unitActions(property),
];

function Units({ property }: { property: PropertyDetail }) {
  const { data: leases } = useLeases();
  const { data: workOrders } = useWorkOrders();
  const rows = property.units.map((unit) => ({
    unit,
    leases: leases && findUnitLeases(unit.id, leases),
    workOrderCount:
      workOrders?.filter(
        (order) => order.unitId === unit.id && !order.archivedAt && isUnfinished(order.status),
      ).length ?? 0,
  }));
  const archived = rows.filter(({ unit }) => unit.archivedAt);
  return (
    <Section
      title="Units"
      action={
        <CanEdit>
          <FormDialog
            title="Add unit"
            trigger={
              <Button variant="outline" size="sm">
                Add unit
              </Button>
            }
          >
            {(close) => <UnitForm propertyId={property.id} showLabel onSaved={close} />}
          </FormDialog>
        </CanEdit>
      }
    >
      <DataTable
        label="Units"
        columns={unitColumns(property)}
        rows={rows.filter(({ unit }) => !unit.archivedAt)}
        rowKey={({ unit }) => unit.id}
      />
      <ArchivedList count={archived.length}>
        <DataTable
          label="Archived units"
          columns={[unitName, { ...unitActions(property), width: 'md:w-40' }]}
          rows={archived}
          rowKey={({ unit }) => unit.id}
        />
      </ArchivedList>
    </Section>
  );
}

function HomeSize({ property, unit }: { property: PropertyDetail; unit: Unit }) {
  return (
    <Section
      title="Home"
      action={
        <CanEdit>
          <FormDialog
            title="Edit home size"
            trigger={
              <Button variant="ghost" size="sm" aria-label="Edit home size">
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
  );
}

function PropertyDetails({ property }: { property: PropertyDetail }) {
  const { purchaseDate, purchasePriceCents } = property;
  return (
    <Section title="Property details">
      <Details
        items={[
          {
            label: 'Owner',
            value: (
              <Link to={`/owners/${property.ownerId}`} className="text-link">
                {property.ownerName}
              </Link>
            ),
          },
          { label: 'Type', value: PROPERTY_TYPE_LABELS[property.type] },
          ...(property.type === 'multi_unit'
            ? [{ label: 'Nickname', value: property.nickname }]
            : []),
          { label: 'Purchase date', value: purchaseDate && formatDate(purchaseDate) },
          {
            label: 'Purchase price',
            value: purchasePriceCents === undefined ? undefined : formatMoney(purchasePriceCents),
          },
          { label: 'Year built', value: property.yearBuilt },
          { label: 'Notes', value: property.notes },
        ]}
      />
    </Section>
  );
}

export function PropertyOverview() {
  const property = useTabProperty();
  const home =
    property.type === 'single_family'
      ? property.units.find((candidate) => !candidate.archivedAt)
      : undefined;
  return (
    <div className="grid gap-8">
      <PortfolioStats properties={[property]} />
      <DetailLayout
        asideLast
        aside={
          <>
            {home && <HomeSize property={property} unit={home} />}
            <PropertyDetails property={property} />
          </>
        }
      >
        {property.type === 'multi_unit' && <Units property={property} />}
        {home && (
          <Section title="Lease">
            <UnitOccupancy unitId={home.id} />
          </Section>
        )}
      </DetailLayout>
    </div>
  );
}
