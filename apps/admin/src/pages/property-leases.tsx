import { isOpen } from '@pms/shared';
import { useNavigate } from 'react-router';
import { ArchivedList } from '@/components/archived-list';
import { Section } from '@/components/details';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { NewLeaseForm } from '@/features/leases/lease-form';
import { LeaseList } from '@/features/leases/lease-list';
import { useLeases } from '@/features/leases/use-leases';
import { TabToolbar, useTabProperty } from './property';

export function PropertyLeases() {
  const property = useTabProperty();
  const navigate = useNavigate();
  const query = useLeases();
  const leases = query.data?.filter((lease) => lease.propertyId === property.id);
  const active = leases?.filter((lease) => !lease.archivedAt);
  const open = active?.filter((lease) => isOpen(lease.status)) ?? [];
  const past = active?.filter((lease) => !isOpen(lease.status)) ?? [];
  const archived = leases?.filter((lease) => lease.archivedAt) ?? [];

  return (
    <>
      {!property.archivedAt && (
        <CanEdit>
          <TabToolbar>
            <FormDialog
              title="Add lease"
              description="For tenants who are staying on, open their lease and renew it instead."
              trigger={<Button>Add lease</Button>}
            >
              {() => (
                <NewLeaseForm
                  property={property}
                  onSaved={(lease) => navigate(`/leases/${lease.id}`)}
                />
              )}
            </FormDialog>
          </TabToolbar>
        </CanEdit>
      )}
      <QueryStatus query={query} loading="Loading leases…" />
      <div className="grid gap-8">
        {active?.length === 0 && (
          <EmptyState title="No leases yet">
            Add the current lease to start tracking rent.
          </EmptyState>
        )}
        {open.length > 0 && (
          <Section title="Current and upcoming">
            <LeaseList label="Current and upcoming leases" leases={open} by="tenants" />
          </Section>
        )}
        {past.length > 0 && (
          <Section title="Past">
            <LeaseList label="Past leases" leases={past} by="tenants" />
          </Section>
        )}
        <ArchivedList count={archived.length}>
          <LeaseList label="Archived leases" leases={archived} by="tenants" />
        </ArchivedList>
      </div>
    </>
  );
}
