import { zodResolver } from '@hookform/resolvers/zod';
import { type InviteUserInput, inviteUserSchema, ROLE_LABELS, ROLES } from '@pms/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { applyApiError } from '@/lib/form-errors';
import { useInviteUser } from './use-users';

function InviteForm({ onDone }: { onDone: () => void }) {
  const invite = useInviteUser();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteUserInput>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: { name: '', email: '', role: 'manager' },
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      await invite.mutateAsync(input);
      onDone();
    } catch (error) {
      applyApiError(error, setError);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}
      <FormField label="Name" error={errors.name?.message}>
        {(control) => <Input {...control} {...register('name')} autoComplete="off" />}
      </FormField>
      <FormField label="Google account email" error={errors.email?.message}>
        {(control) => <Input {...control} {...register('email')} type="email" autoComplete="off" />}
      </FormField>
      <FormField label="Access" error={errors.role?.message}>
        {(control) => (
          <NativeSelect {...control} {...register('role')}>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <Button type="submit" disabled={isSubmitting}>
        Add person
      </Button>
    </form>
  );
}

export function InviteDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Add person</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add person</DialogTitle>
          <DialogDescription>
            They can sign in with this Google account right away. No email is sent, so let them
            know.
          </DialogDescription>
        </DialogHeader>
        <InviteForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
