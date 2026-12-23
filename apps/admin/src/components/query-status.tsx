import type { UseQueryResult } from '@tanstack/react-query';
import { Skeleton } from '@/components/skeleton';
import { Button } from '@/components/ui/button';

type Props = {
  query: UseQueryResult<unknown>;
  /** Read to screen readers while the skeleton shows. */
  loading: string;
};

const WIDTHS = ['w-48', 'w-64', 'w-40', 'w-56'];

/** The loading and error states of a query. Renders nothing once there is data. */
export function QueryStatus({ query, loading }: Props) {
  if (query.data !== undefined) return null;
  if (query.isPending) {
    return (
      <div role="status" className="surface">
        <span className="sr-only">{loading}</span>
        <div className="divide-y" aria-hidden>
          {WIDTHS.map((width) => (
            <div key={width} className="flex items-center justify-between gap-6 px-4 py-4">
              <div className="grid gap-2">
                <Skeleton className={width} />
                <Skeleton className="h-2.5 w-28" />
              </div>
              <Skeleton className="w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div role="alert" className="surface grid justify-items-start gap-3 p-5">
      <p>{query.error?.message}</p>
      <Button variant="outline" onClick={() => query.refetch()}>
        Try again
      </Button>
    </div>
  );
}
