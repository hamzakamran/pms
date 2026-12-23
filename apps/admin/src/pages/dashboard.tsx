import { type Dashboard, MAX_REMINDER_DAYS } from '@pms/shared';
import { Link } from 'react-router';
import { Section } from '@/components/details';
import { QueryStatus } from '@/components/query-status';
import { Stats } from '@/components/stats';
import { Button } from '@/components/ui/button';
import { DeadlineList } from '@/features/dashboard/deadline-list';
import { useDashboard } from '@/features/dashboard/use-dashboard';
import { RentRowItem } from '@/features/rent/rent-row';
import { WorkOrderList } from '@/features/work-orders/work-order-list';
import { PageHeader } from '@/layout/page-header';
import { formatMoney } from '@/lib/format';

const none = (text: string) => <p className="text-muted-foreground">{text}</p>;

function Overview({ dashboard }: { dashboard: Dashboard }) {
  const { units, receivedThisMonthCents, lateRent, workOrders, deadlines } = dashboard;
  const lateCents = lateRent.reduce((sum, row) => sum + row.lateCents, 0);
  return (
    <div className="grid gap-8">
      <Stats
        items={[
          { label: 'Leased', value: `${units.occupied} of ${units.total}` },
          { label: 'Late rent', value: formatMoney(lateCents) },
          { label: 'Received this month', value: formatMoney(receivedThisMonthCents) },
          { label: 'Work orders to do', value: workOrders.length },
        ]}
      />
      <Section title="Late rent">
        {lateRent.length === 0 ? (
          none('No one is late.')
        ) : (
          <ul className="divide-y overflow-hidden rounded-lg border bg-card">
            {lateRent.map((row) => (
              <RentRowItem key={row.lease.id} row={row} />
            ))}
          </ul>
        )}
      </Section>
      <Section title="Coming up">
        {deadlines.length === 0 ? (
          none(`No leases, insurance or LLC filings are due in the next ${MAX_REMINDER_DAYS} days.`)
        ) : (
          <DeadlineList deadlines={deadlines} />
        )}
      </Section>
      <Section title="Work orders to do">
        {workOrders.length === 0 ? none('Nothing to do.') : <WorkOrderList orders={workOrders} />}
      </Section>
    </div>
  );
}

export function DashboardPage() {
  const query = useDashboard();
  const dashboard = query.data;
  const isNew = dashboard?.units.total === 0 && dashboard.deadlines.length === 0;
  return (
    <>
      <PageHeader title="Dashboard" />
      <QueryStatus query={query} loading="Loading dashboard…" />
      {isNew && (
        <div className="grid justify-items-start gap-4">
          <p className="text-muted-foreground">
            Rent, leases and repairs show up here once you have a property. Start with the LLC or
            person that owns it.
          </p>
          <Button asChild>
            <Link to="/owners">Go to owners</Link>
          </Button>
        </div>
      )}
      {dashboard && !isNew && <Overview dashboard={dashboard} />}
    </>
  );
}
