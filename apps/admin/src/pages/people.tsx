import { ROLE_LABELS, ROLES, roleSchema, type User } from '@pms/shared';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { useCurrentUser } from '@/features/auth/use-auth';
import { InviteDialog } from '@/features/users/invite-dialog';
import { useUpdateUser, useUsers } from '@/features/users/use-users';
import { PageHeader } from '@/layout/page-header';

const STATUS_TEXT: Record<User['status'], string> = {
  active: 'Active',
  invited: "Hasn't signed in yet",
  disabled: 'Access removed',
};

function PersonRow({ person, isSelf }: { person: User; isSelf: boolean }) {
  const update = useUpdateUser(person.id);
  const disabled = person.status === 'disabled';
  return (
    <li className="grid gap-3 p-4 md:grid-cols-[1fr_11rem_9rem] md:items-center md:gap-6">
      <div className="min-w-0">
        <p className="font-medium">{isSelf ? `${person.name} (you)` : person.name}</p>
        <p className="truncate text-sm text-muted-foreground">{person.email}</p>
        <p className="text-sm text-muted-foreground">{STATUS_TEXT[person.status]}</p>
      </div>
      {isSelf ? (
        <p className="text-sm md:col-span-2">{ROLE_LABELS[person.role]}</p>
      ) : (
        <>
          <NativeSelect
            aria-label={`Access for ${person.name}`}
            value={person.role}
            disabled={disabled || update.isPending}
            onChange={(event) => update.mutate({ role: roleSchema.parse(event.target.value) })}
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </NativeSelect>
          <Button
            variant="outline"
            aria-label={`${disabled ? 'Restore' : 'Remove'} access for ${person.name}`}
            disabled={update.isPending}
            onClick={() => update.mutate({ disabled: !disabled })}
          >
            {disabled ? 'Restore access' : 'Remove access'}
          </Button>
        </>
      )}
      {update.error && (
        <p role="alert" className="text-sm text-destructive md:col-span-3">
          {update.error.message}
        </p>
      )}
    </li>
  );
}

export function PeoplePage() {
  const me = useCurrentUser();
  const { data: people, error, isPending, refetch } = useUsers();
  return (
    <div className="max-w-3xl">
      <PageHeader title="People" action={<InviteDialog />} />
      {isPending && <p role="status">Loading people…</p>}
      {error && (
        <div role="alert" className="grid justify-items-start gap-3">
          <p>{error.message}</p>
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}
      {people && (
        <ul className="divide-y rounded-lg border bg-card">
          {people.map((person) => (
            <PersonRow key={person.id} person={person} isSelf={person.id === me.id} />
          ))}
        </ul>
      )}
    </div>
  );
}
