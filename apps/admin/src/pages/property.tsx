import type { PropertyDetail } from '@pms/shared';
import { cn } from 'cn';
import { useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useOutletContext, useParams } from 'react-router';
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
  { to: 'insurance', label: 'Insurance' },
  { to: 'work-orders', label: 'Work orders' },
];

/** The property shown by the page around the current tab. */
export const useTabProperty = () => useOutletContext<PropertyDetail>();

/** The tabs scroll sideways on phones, so the current one is brought into view. */
function Tabs() {
  const nav = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const current = nav.current?.querySelector('[aria-current="page"]');
    current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);
  return (
    <nav
      ref={nav}
      aria-label="Property"
      className="mb-6 flex gap-4 overflow-x-auto border-b md:gap-6"
    >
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
  );
}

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
      <Tabs />
      <Outlet context={property} />
    </>
  );
}
