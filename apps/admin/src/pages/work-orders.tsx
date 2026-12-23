import { useNavigate } from 'react-router';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { useProperties } from '@/features/properties/use-properties';
import { useWorkOrders } from '@/features/work-orders/use-work-orders';
import { NewWorkOrderForm } from '@/features/work-orders/work-order-form';
import { WorkOrderSections } from '@/features/work-orders/work-order-sections';
import { PageHeader } from '@/layout/page-header';

export function WorkOrdersPage() {
  const navigate = useNavigate();
  const query = useWorkOrders();
  const properties = useProperties();
  const hasProperty = properties.data?.some((property) => !property.archivedAt);
  return (
    <>
      <PageHeader
        title="Work orders"
        action={
          hasProperty && (
            <CanEdit>
              <FormDialog title="Add work order" trigger={<Button>Add work order</Button>}>
                {() => (
                  <NewWorkOrderForm onSaved={(order) => navigate(`/work-orders/${order.id}`)} />
                )}
              </FormDialog>
            </CanEdit>
          )
        }
      />
      <QueryStatus query={query} loading="Loading work orders…" />
      {query.data?.length === 0 && (
        <p className="text-muted-foreground">
          {hasProperty === false
            ? 'Work orders belong to a property, so add a property first.'
            : 'No work orders yet. Add one for a repair, inspection or other job.'}
        </p>
      )}
      {query.data && <WorkOrderSections orders={query.data} />}
    </>
  );
}
