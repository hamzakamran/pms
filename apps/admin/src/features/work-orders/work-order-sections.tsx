import { isUnfinished, WORK_ORDER_PRIORITIES, type WorkOrder } from '@pms/shared';
import { ArchivedList } from '@/components/archived-list';
import { Section } from '@/components/details';
import { formatMoney } from '@/lib/format';
import { WorkOrderList } from './work-order-list';

const urgency = ({ priority }: WorkOrder) => WORK_ORDER_PRIORITIES.indexOf(priority);

type Props = { orders: WorkOrder[]; showAddress?: boolean };

/** Work orders split into what still needs doing and what is finished. */
export function WorkOrderSections({ orders, showAddress }: Props) {
  const active = orders.filter((order) => !order.archivedAt);
  const archived = orders.filter((order) => order.archivedAt);
  const unfinished = active
    .filter((order) => isUnfinished(order.status))
    .sort((a, b) => urgency(a) - urgency(b) || a.reportedOn.localeCompare(b.reportedOn));
  const finished = active.filter((order) => !isUnfinished(order.status));
  const spentCents = finished.reduce((sum, order) => sum + (order.costCents ?? 0), 0);
  return (
    <div className="grid gap-8">
      {unfinished.length > 0 && (
        <Section title="To do">
          <WorkOrderList label="Work orders to do" orders={unfinished} showAddress={showAddress} />
        </Section>
      )}
      {finished.length > 0 && (
        <Section
          title="Finished"
          action={
            spentCents > 0 && (
              <p className="text-muted-foreground">{formatMoney(spentCents)} spent</p>
            )
          }
        >
          <WorkOrderList
            label="Finished work orders"
            orders={finished}
            showAddress={showAddress}
            finished
          />
        </Section>
      )}
      <ArchivedList count={archived.length}>
        <WorkOrderList label="Archived work orders" orders={archived} showAddress={showAddress} />
      </ArchivedList>
    </div>
  );
}
