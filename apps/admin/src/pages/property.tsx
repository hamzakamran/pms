import type { PropertyDetail } from '@pms/shared';
import { cn } from 'cn';
import { NavLink, Outlet, useOutletContext, useParams } from 'react-router';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { EditPropertyForm } from '@/features/properties/property-form';
import { useProperty } from '@/features/properties/use-properties';
import { PageHeader } from '@/layout/page-header';
import { formatCity, formatStreet } from '@/lib/format';

const back = { to: '/properties', label: 'Properties' };

const tabs = [
  { to: '.', label: 'Overview' },
  { to: 'leases', label: 'Leases' },
  { to: 'documents', label: 'Documents' },
];

/** The property shown by the page around the current tab. */
export const useTabProperty = () => useOutletContext<PropertyDetail>();

/** Header and tabs shared by every screen about one property. */
export function PropertyPage() {
  const { propertyId = '' } = useParams();
  const query = useProperty(propertyId);
  const property = query.data;

  if (!property) {
    return (
      <>
        <PageHeader title="Property" back={back} />
        <QueryStatus query={query} loading="Loading property…" />
      </>
    );
  }
  return (
    <>
      <PageHeader
        title={formatStreet(property.address)}
        subtitle={`${formatCity(property.address)}${property.archivedAt ? ', archived' : ''}`}
        back={back}
        action={
          !property.archivedAt && (
            <CanEdit>
              <FormDialog title="Edit property" trigger={<Button variant="outline">Edit</Button>}>
                {(close) => <EditPropertyForm property={property} onSaved={close} />}
              </FormDialog>
            </CanEdit>
          )
        }
      />
      <nav aria-label="Property" className="mb-6 flex gap-6 overflow-x-auto border-b">
        {tabs.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              cn(
                'flex h-11 items-center border-b-2 border-transparent font-medium whitespace-nowrap text-muted-foreground hover:text-foreground',
                isActive && 'border-primary text-primary hover:text-primary',
              )
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet context={property} />
    </>
  );
}
