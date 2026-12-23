import { useState } from 'react';
import { useNavigate } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { SearchField } from '@/components/search-field';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { useProperties } from '@/features/properties/use-properties';
import { useWorkOrders } from '@/features/work-orders/use-work-orders';
import { NewWorkOrderForm } from '@/features/work-orders/work-order-form';
import { WorkOrderSections } from '@/features/work-orders/work-order-sections';
import { PageHeader } from '@/layout/page-header';
import { formatHome } from '@/lib/format';
import { matchesSearch } from '@/lib/search';

export function WorkOrdersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const query = useWorkOrders();
  const properties = useProperties();
  const hasProperty = properties.data?.some((property) => !property.archivedAt);
  const found = query.data?.filter((order) =>
    matchesSearch(search, [order.title, order.vendorName, formatHome(order)]),
  );
  return (
    <>
      <PageHeader
        title="Work orders"
        subtitle="Repairs, inspections and other jobs, most urgent first"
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
        <EmptyState title="No work orders yet">
          {hasProperty === false
            ? 'Work orders belong to a property, so add a property first.'
            : 'Add one for a repair, inspection or other job.'}
        </EmptyState>
      )}
      {query.data && query.data.length > 0 && (
        <div className="grid gap-4">
          <SearchField
            label="Search work orders"
            placeholder="Search by work, vendor or address"
            value={search}
            onChange={setSearch}
          />
          {found?.length === 0 ? (
            <EmptyState title={`No work orders match “${search}”`} />
          ) : (
            <WorkOrderSections orders={found ?? []} />
          )}
        </div>
      )}
    </>
  );
}
