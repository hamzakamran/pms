import type { PropertyDetail } from '@pms/shared';
import { cn } from 'cn';
import { type ReactNode, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useOutletContext, useParams } from 'react-router';
import { ArchiveMenu } from '@/components/archive-button';
import { FormDialog } from '@/components/form-dialog';
import { QueryStatus } from '@/components/query-status';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { CanEdit } from '@/features/auth/can-edit';
import { EditPropertyForm } from '@/features/properties/property-form';
import { propertyRefreshKeys, useProperty } from '@/features/properties/use-properties';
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

/** The main action of a tab, in the same place on each one. */
export const TabToolbar = ({ children }: { children: ReactNode }) => (
  <div className="mb-4 flex flex-wrap items-center justify-end gap-3">{children}</div>
);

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
      className="-mx-4 mb-5 flex gap-5 overflow-x-auto border-b px-4 [scrollbar-width:none] md:mx-0 md:mb-6 md:gap-6 md:px-0"
    >
      {tabs.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn(
              'focus-ring flex h-11 items-center border-b-2 border-transparent font-medium whitespace-nowrap text-muted-foreground transition-colors duration-120 hover:text-foreground focus-visible:-outline-offset-2 md:h-10',
              isActive && 'border-primary text-foreground',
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
        subtitle={[property.nickname, formatCity(property.address)].filter(Boolean).join(', ')}
        status={property.archivedAt && <StatusBadge tone="neutral">Archived</StatusBadge>}
        back={back}
        action={
          <CanEdit>
            {!property.archivedAt && (
              <FormDialog title="Edit property" trigger={<Button variant="outline">Edit</Button>}>
                {(close) => <EditPropertyForm property={property} onSaved={close} />}
              </FormDialog>
            )}
            <ArchiveMenu
              path={`/properties/${property.id}`}
              refresh={propertyRefreshKeys}
              archived={Boolean(property.archivedAt)}
              what="property"
            />
          </CanEdit>
        }
      />
      <Tabs />
      <Outlet context={property} />
    </>
  );
}
