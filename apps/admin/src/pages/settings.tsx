import { hasRole, ROLE_LABELS } from '@pms/shared';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar } from '@/components/avatar';
import { Section } from '@/components/details';
import { Button } from '@/components/ui/button';
import { useCurrentUser, useSignOut } from '@/features/auth/use-auth';
import { PageHeader } from '@/layout/page-header';

export function SettingsPage() {
  const user = useCurrentUser();
  const signOut = useSignOut();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" />
      <div className="grid gap-8">
        <Section title="Your account">
          <div className="surface flex flex-wrap items-center gap-x-4 gap-y-3 p-4 md:px-5">
            <Avatar name={user.name} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{user.name}</p>
              <p className="type-meta truncate text-muted-foreground">{user.email}</p>
              <p className="type-meta text-muted-foreground">{ROLE_LABELS[user.role]}</p>
            </div>
            <Button variant="outline" pending={signOut.isPending} onClick={() => signOut.mutate()}>
              Sign out
            </Button>
          </div>
          {signOut.error && (
            <p role="alert" className="text-destructive">
              {signOut.error.message}
            </p>
          )}
        </Section>
        {hasRole(user.role, 'admin') && (
          <Section title="Access">
            <Link
              to="/settings/people"
              className="surface focus-ring flex items-center gap-4 p-4 transition-colors duration-120 hover:bg-background md:px-5"
            >
              <span>
                <span className="block font-medium">People</span>
                <span className="type-meta text-muted-foreground">
                  Invite family members and choose what they can do
                </span>
              </span>
              <ChevronRight className="ml-auto size-4 text-muted-foreground" aria-hidden />
            </Link>
          </Section>
        )}
      </div>
    </div>
  );
}
