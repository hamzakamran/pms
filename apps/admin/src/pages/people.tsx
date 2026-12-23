import { ROLE_LABELS, ROLES, roleSchema, type User } from '@pms/shared';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { CellNote, type Column, DataTable } from '@/components/data-table';
import { QueryStatus } from '@/components/query-status';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { useCurrentUser } from '@/features/auth/use-auth';
import { InviteDialog } from '@/features/users/invite-dialog';
import { useUpdateUser, useUsers } from '@/features/users/use-users';
import { PageHeader } from '@/layout/page-header';
import { formatMoment } from '@/lib/format';
import { showToast } from '@/lib/toast';

const STATUS: Record<User['status'], { tone: Tone; text: string }> = {
  active: { tone: 'good', text: 'Active' },
  invited: { tone: 'info', text: "Hasn't signed in yet" },
  disabled: { tone: 'neutral', text: 'Access removed' },
};

function RoleSelect({ person }: { person: User }) {
  const update = useUpdateUser(person.id);
  return (
    <NativeSelect
      aria-label={`Access for ${person.name}`}
      value={person.role}
      disabled={person.status === 'disabled' || update.isPending}
      onChange={(event) => {
        const role = roleSchema.parse(event.target.value);
        update.mutate(
          { role },
          {
            onSuccess: () => showToast(`${person.name} now has ${ROLE_LABELS[role]} access`),
            onError: (error) => showToast(error.message, { tone: 'error' }),
          },
        );
      }}
    >
      {ROLES.map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </NativeSelect>
  );
}

function AccessButton({ person }: { person: User }) {
  const update = useUpdateUser(person.id);
  if (person.status === 'disabled') {
    return (
      <Button
        variant="outline"
        size="sm"
        aria-label={`Restore access for ${person.name}`}
        pending={update.isPending}
        onClick={() =>
          update.mutate(
            { disabled: false },
            {
              onSuccess: () => showToast('Access restored'),
              onError: (error) => showToast(error.message, { tone: 'error' }),
            },
          )
        }
      >
        Restore access
      </Button>
    );
  }
  return (
    <ConfirmDialog
      title={`Remove access for ${person.name}?`}
      description="They are signed out everywhere right away. You can restore their access later."
      confirmLabel="Remove access"
      onConfirm={async () => {
        await update.mutateAsync({ disabled: true });
        showToast('Access removed');
      }}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Remove access for ${person.name}`}>
          Remove access
        </Button>
      }
    />
  );
}

const columnsFor = (myId: string): Column<User>[] => [
  {
    key: 'name',
    header: 'Name',
    phone: 'title',
    sort: ({ name }) => name,
    cell: (person) => (
      <>
        <span className="font-medium">
          {person.id === myId ? `${person.name} (you)` : person.name}
        </span>
        <CellNote className="truncate">{person.email}</CellNote>
      </>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    phone: 'meta',
    width: 'md:w-44',
    sort: ({ status }) => status,
    cell: ({ status }) => (
      <StatusBadge tone={STATUS[status].tone}>{STATUS[status].text}</StatusBadge>
    ),
  },
  {
    key: 'seen',
    header: 'Last sign-in',
    phone: 'hidden',
    width: 'md:w-32',
    needs: 'wide',
    sort: ({ lastSignInAt }) => lastSignInAt ?? undefined,
    cell: ({ lastSignInAt }) => (
      <span className="text-muted-foreground">
        {lastSignInAt ? formatMoment(lastSignInAt) : 'Never'}
      </span>
    ),
  },
  {
    key: 'role',
    header: 'Access',
    phone: 'below',
    width: 'md:w-40',
    interactive: true,
    cell: (person) =>
      person.id === myId ? ROLE_LABELS[person.role] : <RoleSelect person={person} />,
  },
  {
    key: 'action',
    header: 'Remove or restore access',
    hideHeader: true,
    phone: 'action',
    align: 'right',
    width: 'md:w-40',
    interactive: true,
    cell: (person) => (person.id === myId ? null : <AccessButton person={person} />),
  },
];

export function PeoplePage() {
  const me = useCurrentUser();
  const query = useUsers();
  return (
    <>
      <PageHeader
        title="People"
        subtitle="Who can sign in, and what they can do"
        back={{ to: '/settings', label: 'Settings' }}
        action={<InviteDialog />}
      />
      <QueryStatus query={query} loading="Loading people…" />
      {query.data && (
        <DataTable
          label="People"
          columns={columnsFor(me.id)}
          rows={query.data}
          rowKey={({ id }) => id}
        />
      )}
    </>
  );
}
