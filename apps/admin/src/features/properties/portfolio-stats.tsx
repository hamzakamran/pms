import { isOccupied, isUnfinished, type Property } from '@pms/shared';
import { Stats } from '@/components/stats';
import { useLeases, useRent } from '@/features/leases/use-leases';
import { useWorkOrders } from '@/features/work-orders/use-work-orders';
import { formatMoney } from '@/lib/format';
import { Elevation } from './elevation';
import { addOccupancy, findOccupancy } from './occupancy';

/** How one property, or all of an owner's, is doing right now. */
export function PortfolioStats({ properties }: { properties: Property[] }) {
  const { data: leases } = useLeases();
  const { data: rent } = useRent();
  const { data: workOrders } = useWorkOrders();
  const ids = new Set(properties.map(({ id }) => id));

  const occupancy =
    leases && addOccupancy(properties.map((property) => findOccupancy(property, leases)));
  const rentCents = leases
    ?.filter((lease) => ids.has(lease.propertyId) && !lease.archivedAt && isOccupied(lease.status))
    .reduce((sum, lease) => sum + lease.rentCents, 0);

  const rows = rent?.rows.filter(({ lease }) => ids.has(lease.propertyId));
  const owedCents = rows?.reduce((sum, { balanceCents }) => sum + Math.max(0, balanceCents), 0);
  const lateCents = rows?.reduce((sum, row) => sum + row.lateCents, 0) ?? 0;

  const toDo = workOrders?.filter(
    (order) => ids.has(order.propertyId) && !order.archivedAt && isUnfinished(order.status),
  );
  const urgent = toDo?.filter(({ priority }) => priority === 'urgent').length ?? 0;

  return (
    <Stats
      items={[
        {
          label: 'Leased',
          value: occupancy && `${occupancy.leased} of ${occupancy.total}`,
          detail: occupancy && <Elevation occupancy={occupancy} className="pt-1" />,
        },
        {
          label: 'Monthly rent',
          value: rentCents === undefined ? undefined : formatMoney(rentCents),
          detail: 'From current leases',
        },
        {
          label: 'Owed',
          value: owedCents === undefined ? undefined : formatMoney(owedCents),
          detail:
            lateCents > 0 ? (
              <span className="text-destructive">{formatMoney(lateCents)} late</span>
            ) : (
              'Nothing late'
            ),
        },
        {
          label: 'Work orders to do',
          value: toDo?.length,
          detail:
            urgent > 0 ? <span className="text-destructive">{urgent} urgent</span> : 'None urgent',
        },
      ]}
    />
  );
}
