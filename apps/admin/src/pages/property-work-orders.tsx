import { useNavigate } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { useWorkOrders } from '@/features/work-orders/use-work-orders';
import { NewWorkOrderForm } from '@/features/work-orders/work-order-form';
import { WorkOrderSections } from '@/features/work-orders/work-order-sections';
import { TabToolbar, useTabProperty } from './property';

export function PropertyWorkOrders() {
  const property = useTabProperty();
  const navigate = useNavigate();
  const query = useWorkOrders();
  const orders = query.data?.filter((order) => order.propertyId === property.id);
  return (
    <>
      {!property.archivedAt && (
        <CanEdit>
          <TabToolbar>
            <FormDialog title="Add work order" trigger={<Button>Add work order</Button>}>
              {() => (
                <NewWorkOrderForm
                  propertyId={property.id}
                  onSaved={(order) => navigate(`/work-orders/${order.id}`)}
                />
              )}
            </FormDialog>
          </TabToolbar>
        </CanEdit>
      )}
      <QueryStatus query={query} loading="Loading work orders…" />
      {orders?.length === 0 && (
        <EmptyState title="No work orders yet">
          Add one for a repair, inspection or other job.
        </EmptyState>
      )}
      {orders && orders.length > 0 && <WorkOrderSections orders={orders} showAddress={false} />}
    </>
  );
}
