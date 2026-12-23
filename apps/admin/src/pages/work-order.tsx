import { isUnfinished, WORK_ORDER_PRIORITY_LABELS, type WorkOrder } from '@pms/shared';
import { Link, useParams } from 'react-router';
import { ArchiveMenu } from '@/components/archive-button';
import { ArchivedList } from '@/components/archived-list';
import { DetailLayout, Details, Section } from '@/components/details';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { DocumentList } from '@/features/documents/document-list';
import { UploadForm } from '@/features/documents/upload-form';
import { useDocuments } from '@/features/documents/use-documents';
import { useWorkOrders } from '@/features/work-orders/use-work-orders';
import { WorkOrderBadges } from '@/features/work-orders/work-order-badges';
import { EditWorkOrderForm } from '@/features/work-orders/work-order-form';
import { PageHeader } from '@/layout/page-header';
import { formatDate, formatHome, formatMoney } from '@/lib/format';
import { workOrdersKey } from '@/lib/query-client';

const back = { to: '/work-orders', label: 'Work orders' };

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
              trigger={
                <Button variant="outline" size="sm">
                  Add files
                </Button>
              }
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
      {active?.length === 0 && (
        <EmptyState title="No files yet">Keep the invoice and photos of the work here.</EmptyState>
      )}
      {active && active.length > 0 && (
        <DocumentList label="Receipts and photos" documents={active} />
      )}
      <ArchivedList count={archived.length}>
        <DocumentList label="Archived files" documents={archived} archived />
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
        {query.data && <EmptyState title="This work order doesn't exist" />}
      </>
    );
  }
  const { completedOn, costCents } = order;
  const isArchived = Boolean(order.archivedAt);
  return (
    <>
      <PageHeader
        title={order.title}
        subtitle={formatHome(order)}
        status={
          <>
            <WorkOrderBadges order={order} />
            {isArchived && <StatusBadge tone="neutral">Archived</StatusBadge>}
          </>
        }
        back={back}
        action={
          <CanEdit>
            {!isArchived && (
              <FormDialog title="Edit work order" trigger={<Button variant="outline">Edit</Button>}>
                {(close) => <EditWorkOrderForm order={order} onSaved={close} />}
              </FormDialog>
            )}
            <ArchiveMenu
              path={`/work-orders/${order.id}`}
              refresh={[workOrdersKey]}
              archived={isArchived}
              what="work order"
            />
            {isUnfinished(order.status) && !isArchived && (
              <FormDialog title="Mark completed" trigger={<Button>Mark completed</Button>}>
                {(close) => <EditWorkOrderForm order={order} complete onSaved={close} />}
              </FormDialog>
            )}
          </CanEdit>
        }
      />
      <DetailLayout
        aside={
          <Section title="Job details">
            <Details
              items={[
                {
                  label: 'Property',
                  value: (
                    <Link to={`/properties/${order.propertyId}/work-orders`} className="text-link">
                      {formatHome(order)}
                    </Link>
                  ),
                },
                { label: 'Priority', value: WORK_ORDER_PRIORITY_LABELS[order.priority] },
                { label: 'Reported', value: formatDate(order.reportedOn) },
                ...(completedOn ? [{ label: 'Completed', value: formatDate(completedOn) }] : []),
                { label: 'Vendor', value: order.vendorName },
                {
                  label: 'Cost',
                  value: costCents === undefined ? undefined : formatMoney(costCents),
                },
                { label: 'Added by', value: order.createdByName },
              ]}
            />
          </Section>
        }
      >
        <Section title="Description">
          <div className="surface p-4 md:px-5">
            <p className="max-w-prose break-words whitespace-pre-line">
              {order.description ?? <span className="text-muted-foreground">Not added</span>}
            </p>
          </div>
        </Section>
        <Receipts order={order} />
      </DetailLayout>
    </>
  );
}
