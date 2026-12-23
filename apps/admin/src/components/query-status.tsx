import type { UseQueryResult } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';

type Props = { query: UseQueryResult<unknown>; loading: string };

/** The loading and error states of a query. Renders nothing once there is data. */
export function QueryStatus({ query, loading }: Props) {
  if (query.data !== undefined) return null;
  if (query.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        {loading}
      </p>
    );
  }
  return (
    <div role="alert" className="grid justify-items-start gap-3">
      <p>{query.error?.message}</p>
      <Button variant="outline" onClick={() => query.refetch()}>
        Try again
      </Button>
    </div>
  );
}
