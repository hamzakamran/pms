import { isUnfinished, WORK_ORDER_PRIORITY_LABELS, type WorkOrder } from '@pms/shared';
import { Link, useParams } from 'react-router';
import { ArchiveButton } from '@/components/archive-button';
import { ArchivedList } from '@/components/archived-list';
import { Details, Section } from '@/components/details';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { DocumentRow } from '@/features/documents/document-row';
import { UploadForm } from '@/features/documents/upload-form';
import { useDocuments } from '@/features/documents/use-documents';
import { useWorkOrders } from '@/features/work-orders/use-work-orders';
import { WorkOrderBadges } from '@/features/work-orders/work-order-badges';
import { EditWorkOrderForm } from '@/features/work-orders/work-order-form';
import { PageHeader } from '@/layout/page-header';
import { formatDate, formatHome, formatMoney } from '@/lib/format';
import { workOrdersKey } from '@/lib/query-client';

const back = { to: '/work-orders', label: 'Work orders' };
const listStyle = 'divide-y rounded-lg border bg-card';

function Receipts({ order }: { order: WorkOrder }) {
  const query = useDocuments(order.propertyId);
  const documents = query.data?.filter((document) => document.workOrderId === order.id);
  const active = documents?.filter((document) => !document.archivedAt);
  const archived = documents?.filter((document) => document.archivedAt) ?? [];
  return (
    <Section
      title="Receipts and photos"
      action={
        !order.archivedAt && (
          <CanEdit>
            <FormDialog
              title="Add receipts or photos"
              description="These are also filed under the property's documents."
              trigger={<Button variant="outline">Add files</Button>}
            >
              {(close) => (
                <UploadForm
                  propertyId={order.propertyId}
                  workOrderId={order.id}
                  initialCategory="receipt"
                  onDone={close}
                />
              )}
            </FormDialog>
          </CanEdit>
        )
      }
    >
      <QueryStatus query={query} loading="Loading files…" />
      {active?.length === 0 && <p className="text-muted-foreground">No files yet.</p>}
      {active && active.length > 0 && (
        <ul className={listStyle}>
          {active.map((document) => (
            <DocumentRow key={document.id} document={document} />
          ))}
        </ul>
      )}
      <ArchivedList count={archived.length}>
        <ul className={listStyle}>
          {archived.map((document) => (
            <DocumentRow key={document.id} document={document} />
          ))}
        </ul>
      </ArchivedList>
    </Section>
  );
}

export function WorkOrderPage() {
  const { workOrderId } = useParams();
  const query = useWorkOrders();
  const order = query.data?.find(({ id }) => id === workOrderId);

  if (!order) {
    return (
      <>
        <PageHeader title="Work order" back={back} />
        <QueryStatus query={query} loading="Loading work order…" />
        {query.data && <p>This work order doesn't exist.</p>}
      </>
    );
  }
  const { completedOn, costCents } = order;
  return (
    <>
      <PageHeader
        title={order.title}
        subtitle={`${formatHome(order)}${order.archivedAt ? ', archived' : ''}`}
        back={back}
        action={
          !order.archivedAt && (
            <CanEdit>
              <FormDialog title="Edit work order" trigger={<Button variant="outline">Edit</Button>}>
                {(close) => <EditWorkOrderForm order={order} onSaved={close} />}
              </FormDialog>
            </CanEdit>
          )
        }
      />
      <div className="grid gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <WorkOrderBadges order={order} />
          {isUnfinished(order.status) && !order.archivedAt && (
            <CanEdit>
              <FormDialog title="Mark completed" trigger={<Button>Mark completed</Button>}>
                {(close) => <EditWorkOrderForm order={order} complete onSaved={close} />}
              </FormDialog>
            </CanEdit>
          )}
        </div>
        <Details
          items={[
            {
              label: 'Property',
              value: (
                <Link
                  to={`/properties/${order.propertyId}/work-orders`}
                  className="underline underline-offset-4"
                >
                  {formatHome(order)}
                </Link>
              ),
            },
            { label: 'Priority', value: WORK_ORDER_PRIORITY_LABELS[order.priority] },
            { label: 'Reported', value: formatDate(order.reportedOn) },
            ...(completedOn ? [{ label: 'Completed', value: formatDate(completedOn) }] : []),
            { label: 'Vendor or contractor', value: order.vendorName },
            {
              label: 'Cost',
              value: costCents === undefined ? undefined : formatMoney(costCents),
            },
            { label: 'Details', value: order.description },
            { label: 'Added by', value: order.createdByName },
          ]}
        />
        <Receipts order={order} />
        <CanEdit>
          <ArchiveButton
            path={`/work-orders/${order.id}`}
            refresh={[workOrdersKey]}
            archived={Boolean(order.archivedAt)}
            what="work order"
          />
        </CanEdit>
      </div>
    </>
  );
}
