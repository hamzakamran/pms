import { hasRole, ROLE_LABELS } from '@pms/shared';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useCurrentUser, useSignOut } from '@/features/auth/use-auth';
import { PageHeader } from '@/layout/page-header';

export function SettingsPage() {
  const user = useCurrentUser();
  const signOut = useSignOut();
  return (
    <div className="max-w-xl">
      <PageHeader title="Settings" />
      <div className="divide-y rounded-lg border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="min-w-0">
            <p className="font-medium">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            <p className="text-sm text-muted-foreground">{ROLE_LABELS[user.role]}</p>
          </div>
          <Button variant="outline" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
            Sign out
          </Button>
        </div>
        {hasRole(user.role, 'admin') && (
          <Link to="/settings/people" className="flex items-center gap-4 p-4">
            <span>
              <span className="block font-medium">People</span>
              <span className="text-sm text-muted-foreground">
                Invite family members and choose what they can do
              </span>
            </span>
            <ChevronRight className="ml-auto size-5 text-muted-foreground" aria-hidden />
          </Link>
        )}
      </div>
      {signOut.error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {signOut.error.message}
        </p>
      )}
    </div>
  );
}
