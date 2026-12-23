import { inviteUserSchema, ROLE_LABELS, ROLES } from '@pms/shared';
import { FormBody, FormDialog } from '@/components/form-dialog';
import { SelectField, TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { useApiForm } from '@/lib/use-api-form';
import { useInviteUser } from './use-users';

function InviteForm({ onDone }: { onDone: () => void }) {
  const invite = useInviteUser();
  const { form, onSubmit } = useApiForm({
    schema: inviteUserSchema,
    defaultValues: { role: 'manager' },
    saved: 'Person added',
    save: async (input) => {
      await invite.mutateAsync(input);
      onDone();
    },
  });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel="Add person">
      <TextField form={form} name="name" label="Name" />
      <TextField form={form} name="email" label="Google account email" type="email" />
      <SelectField
        form={form}
        name="role"
        label="Access"
        options={ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }))}
      />
    </FormBody>
  );
}

export function InviteDialog() {
  return (
    <FormDialog
      title="Add person"
      description="They can sign in with this Google account right away. No email is sent, so let them know."
      trigger={<Button>Add person</Button>}
    >
      {(close) => <InviteForm onDone={close} />}
    </FormDialog>
  );
}
