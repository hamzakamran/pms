import { hasRole, type Role } from '@pms/shared';
import { LoaderCircle } from 'lucide-react';
import { Navigate, Outlet } from 'react-router';
import { Button } from '@/components/ui/button';
import { useCurrentUser, useMe } from './use-auth';

export function RequireUser() {
  const { data: user, error, isPending, refetch } = useMe();
  if (user) return <Outlet />;
  if (isPending) {
    return (
      <div role="status" className="grid min-h-dvh place-items-center">
        <span className="sr-only">Loading…</span>
        <LoaderCircle className="size-5 animate-spin text-sage" aria-hidden />
      </div>
    );
  }
  if (error) {
    return (
      <div className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
        <p>{error.message}</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  return <Navigate to="/sign-in" replace />;
}

/** Hides screens the role can't use. The API enforces the same rule. */
export function RequireRole({ minimum }: { minimum: Role }) {
  return hasRole(useCurrentUser().role, minimum) ? <Outlet /> : <Navigate to="/" replace />;
}
