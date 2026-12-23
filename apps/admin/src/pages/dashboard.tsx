import { type Dashboard, MAX_REMINDER_DAYS, todayIn } from '@pms/shared';
import { Link } from 'react-router';
import { DetailLayout, Section } from '@/components/details';
import { EmptyState } from '@/components/empty-state';
import { QueryStatus } from '@/components/query-status';
import { Stats } from '@/components/stats';
import { Button } from '@/components/ui/button';
import { DeadlineList } from '@/features/dashboard/deadline-list';
import { useDashboard } from '@/features/dashboard/use-dashboard';
import { VacancyList } from '@/features/dashboard/vacancy-list';
import { Elevation } from '@/features/properties/elevation';
import { RentCollection } from '@/features/rent/rent-collection';
import { RentTable } from '@/features/rent/rent-table';
import { WorkOrderList } from '@/features/work-orders/work-order-list';
import { PageHeader } from '@/layout/page-header';
import { formatMoney, formatMonth, formatToday, plural } from '@/lib/format';

function Overview({ dashboard }: { dashboard: Dashboard }) {
  const { units, receivedThisMonthCents, lateRent, workOrders, deadlines } = dashboard;
  const lateCents = lateRent.reduce((sum, row) => sum + row.lateCents, 0);
  const urgent = workOrders.filter(({ priority }) => priority === 'urgent').length;
  return (
    <div className="grid gap-8">
      <Stats
        items={[
          {
            label: 'Late rent',
            value: formatMoney(lateCents),
            detail: lateRent.length > 0 ? plural(lateRent.length, 'home') : 'No one is late',
            to: '/rent',
          },
          {
            label: 'Received this month',
            value: formatMoney(receivedThisMonthCents),
            detail: formatMonth(todayIn()),
            to: '/rent',
          },
          {
            label: 'Work orders to do',
            value: workOrders.length,
            detail:
              urgent > 0 ? (
                <span className="text-destructive">{urgent} urgent</span>
              ) : (
                'None urgent'
              ),
            to: '/work-orders',
          },
          {
            label: 'Leased',
            value: `${units.occupied} of ${units.total}`,
            detail: (
              <Elevation
                occupancy={{ total: units.total, leased: units.occupied, upcoming: 0 }}
                className="pt-1"
              />
            ),
            to: '/properties',
          },
        ]}
      />
      <DetailLayout
        asideLast
        aside={
          <>
            <Section title="Coming up">
              {deadlines.length === 0 ? (
                <EmptyState title="Nothing due">
                  No leases, insurance or LLC filings are due in the next {MAX_REMINDER_DAYS} days.
                </EmptyState>
              ) : (
                <DeadlineList deadlines={deadlines} />
              )}
            </Section>
            <VacancyList />
          </>
        }
      >
        <RentCollection />
        <Section title="Late rent">
          {lateRent.length === 0 ? (
            <EmptyState title="No one is late" />
          ) : (
            <RentTable label="Late rent" rows={lateRent} showStatus={false} />
          )}
        </Section>
        <Section title="Work orders to do">
          {workOrders.length === 0 ? (
            <EmptyState title="Nothing to do" />
          ) : (
            <WorkOrderList label="Work orders to do" orders={workOrders} />
          )}
        </Section>
      </DetailLayout>
    </div>
  );
}

export function DashboardPage() {
  const query = useDashboard();
  const dashboard = query.data;
  const isNew = dashboard?.units.total === 0 && dashboard.deadlines.length === 0;
  return (
    <>
      <PageHeader title="Dashboard" subtitle={formatToday()} />
      <QueryStatus query={query} loading="Loading dashboard…" />
      {isNew && (
        <EmptyState
          title="Add your first property"
          action={
            <Button asChild>
              <Link to="/owners">Go to owners</Link>
            </Button>
          }
        >
          Rent, leases and repairs show up here once you have a property. Start with the LLC or
          person that owns it.
        </EmptyState>
      )}
      {dashboard && !isNew && <Overview dashboard={dashboard} />}
    </>
  );
}
