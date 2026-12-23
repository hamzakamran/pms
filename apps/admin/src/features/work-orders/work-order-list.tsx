import { WORK_ORDER_PRIORITIES, WORK_ORDER_STATUSES, type WorkOrder } from '@pms/shared';
import { CellNote, type Column, DataTable } from '@/components/data-table';
import { formatAmount, formatDate, formatHome } from '@/lib/format';
import { WorkOrderBadges, WorkOrderPriority, WorkOrderStatusBadge } from './work-order-badges';

type Props = {
  label: string;
  orders: WorkOrder[];
  /** Off on a property's own page, where only the unit is worth repeating. */
  showAddress?: boolean;
  /** Finished work is listed by when it was completed instead of its priority. */
  finished?: boolean;
};

const describeDate = ({ completedOn, reportedOn }: WorkOrder) =>
  completedOn ? `Completed ${formatDate(completedOn)}` : `Reported ${formatDate(reportedOn)}`;

const notSet = <span className="text-muted-foreground">Not set</span>;

function columnsFor({ showAddress, finished }: Required<Pick<Props, 'showAddress' | 'finished'>>) {
  const columns: Column<WorkOrder>[] = [
    {
      key: 'title',
      header: 'Work',
      phone: 'title',
      sort: ({ title }) => title,
      cell: (order) => {
        const place = showAddress ? formatHome(order) : (order.unitLabel ?? 'Whole property');
        return (
          <>
            {order.title}
            <CellNote>{place}</CellNote>
          </>
        );
      },
    },
    { key: 'when', header: 'Date', phone: 'meta', phoneOnly: true, cell: describeDate },
    {
      key: 'badges',
      header: 'Status',
      phone: 'below',
      phoneOnly: true,
      cell: (order) => <WorkOrderBadges order={order} />,
    },
    {
      key: 'vendor',
      header: 'Vendor',
      phone: 'hidden',
      needs: 'wide',
      width: 'md:w-40',
      sort: ({ vendorName }) => vendorName,
      cell: ({ vendorName }) => vendorName ?? notSet,
    },
    finished
      ? {
          key: 'completed',
          header: 'Completed',
          phone: 'hidden',
          width: 'md:w-32',
          sort: ({ completedOn }) => completedOn,
          cell: ({ completedOn }) => completedOn && formatDate(completedOn),
        }
      : {
          key: 'reported',
          header: 'Reported',
          phone: 'hidden',
          width: 'md:w-32',
          sort: ({ reportedOn }) => reportedOn,
          cell: ({ reportedOn }) => formatDate(reportedOn),
        },
    {
      key: 'priority',
      header: 'Priority',
      phone: 'hidden',
      width: 'md:w-24',
      sort: ({ priority }) => WORK_ORDER_PRIORITIES.indexOf(priority),
      cell: (order) => <WorkOrderPriority order={order} />,
    },
    {
      key: 'status',
      header: 'Status',
      phone: 'hidden',
      width: 'md:w-28',
      sort: ({ status }) => WORK_ORDER_STATUSES.indexOf(status),
      cell: (order) => <WorkOrderStatusBadge order={order} />,
    },
    {
      key: 'cost',
      header: 'Cost',
      phone: 'side',
      align: 'right',
      needs: 'wide',
      width: 'md:w-28',
      sort: ({ costCents }) => costCents,
      cell: ({ costCents }) => costCents !== undefined && formatAmount(costCents),
    },
  ];
  return columns;
}

export const WorkOrderList = ({ label, orders, showAddress = true, finished = false }: Props) => (
  <DataTable
    label={label}
    columns={columnsFor({ showAddress, finished })}
    rows={orders}
    rowKey={({ id }) => id}
    rowLink={({ id }) => `/work-orders/${id}`}
  />
);
