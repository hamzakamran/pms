import type { WorkOrder } from '@pms/shared';
import { Link } from 'react-router';
import { formatDate, formatHome, formatMoney } from '@/lib/format';
import { WorkOrderBadges } from './work-order-badges';

type Props = {
  orders: WorkOrder[];
  /** Off on a property's own page, where only the unit is worth repeating. */
  showAddress?: boolean;
};

export function WorkOrderList({ orders, showAddress = true }: Props) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {orders.map((order) => {
        const place = showAddress ? formatHome(order) : order.unitLabel;
        const date = order.completedOn
          ? `Completed ${formatDate(order.completedOn)}`
          : `Reported ${formatDate(order.reportedOn)}`;
        return (
          <li key={order.id}>
            <Link
              to={`/work-orders/${order.id}`}
              className="grid gap-2 p-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[1fr_7rem_13rem] md:items-center md:gap-6"
            >
              <span className="min-w-0">
                <span className="block font-medium break-words">{order.title}</span>
                <span className="block text-sm text-muted-foreground">
                  {place ? `${place}. ${date}` : date}
                </span>
              </span>
              {order.costCents !== undefined && (
                <span className="md:text-right">{formatMoney(order.costCents)}</span>
              )}
              <span className="md:col-start-3">
                <WorkOrderBadges order={order} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
