import { isOccupied, type Lease, type Property } from '@pms/shared';
import { CellNote, type Column, DataTable } from '@/components/data-table';
import { useLeases, useRent } from '@/features/leases/use-leases';
import { formatAmount, formatCity, formatDate, formatMoney, formatStreet } from '@/lib/format';
import { Elevation } from './elevation';
import { findOccupancy, type Occupancy } from './occupancy';

function describeOccupancy(property: Property, { leased, total }: Occupancy, current: Lease[]) {
  if (property.type === 'multi_unit') return `${leased} of ${total} units leased`;
  const lease = current[0];
  if (!lease) return 'Vacant';
  if (lease.status === 'past_end') return 'Leased, past end date';
  return lease.lastDay ? `Leased until ${formatDate(lease.lastDay)}` : 'Leased month to month';
}

type Row = {
  property: Property;
  /** These stay undefined until leases and rent have loaded. */
  occupancy?: Occupancy;
  occupancyText?: string;
  rentCents?: number;
  owedCents?: number;
};

function useRows(properties: Property[]): Row[] {
  const { data: leases } = useLeases();
  const { data: rent } = useRent();
  return properties.map((property) => {
    const owedCents = rent?.rows
      .filter(({ lease }) => lease.propertyId === property.id)
      .reduce((sum, { balanceCents }) => sum + Math.max(0, balanceCents), 0);
    if (!leases) return { property, owedCents };
    const occupancy = findOccupancy(property, leases);
    const current = leases.filter(
      (lease) => lease.propertyId === property.id && !lease.archivedAt && isOccupied(lease.status),
    );
    return {
      property,
      occupancy,
      occupancyText: describeOccupancy(property, occupancy, current),
      rentCents: current.reduce((sum, lease) => sum + lease.rentCents, 0),
      owedCents,
    };
  });
}

const columns: Column<Row>[] = [
  {
    key: 'property',
    header: 'Property',
    phone: 'title',
    sort: ({ property }) => formatStreet(property.address),
    cell: ({ property }) => (
      <>
        {formatStreet(property.address)}
        <CellNote>
          {property.nickname
            ? `${property.nickname}, ${formatCity(property.address)}`
            : formatCity(property.address)}
        </CellNote>
      </>
    ),
  },
  {
    key: 'owner',
    header: 'Owner',
    phone: 'meta',
    needs: 'medium',
    width: 'md:w-[22%]',
    sort: ({ property }) => property.ownerName,
    cell: ({ property }) => property.ownerName,
  },
  {
    key: 'occupancy',
    header: 'Occupancy',
    phone: 'below',
    width: 'md:w-64',
    // Most empty units first.
    sort: ({ occupancy }) => occupancy && occupancy.leased - occupancy.total,
    cell: ({ occupancy, occupancyText }) =>
      occupancy && (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 md:grid">
          <Elevation occupancy={occupancy} />
          <CellNote>{occupancyText}</CellNote>
        </span>
      ),
  },
  {
    key: 'rent',
    header: 'Monthly rent',
    phone: 'hidden',
    align: 'right',
    needs: 'medium',
    width: 'md:w-32',
    sort: ({ rentCents }) => rentCents,
    cell: ({ rentCents }) => rentCents !== undefined && formatAmount(rentCents),
  },
  {
    key: 'owed',
    header: 'Owed',
    phone: 'side',
    align: 'right',
    width: 'md:w-28',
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

type Props = {
  label: string;
  properties: Property[];
  /** Off on an owner's own page. */
  showOwner?: boolean;
};

export function PropertyList({ label, properties, showOwner = true }: Props) {
  return (
    <DataTable
      label={label}
      columns={showOwner ? columns : columns.filter(({ key }) => key !== 'owner')}
      rows={useRows(properties)}
      rowKey={({ property }) => property.id}
      rowLink={({ property }) => `/properties/${property.id}`}
    />
  );
}
