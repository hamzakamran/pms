import { type Tenant, tenantInputSchema } from '@pms/shared';
import { FormBody } from '@/components/form-dialog';
import { PhoneField, TextAreaField, TextField } from '@/components/form-fields';
import { useApiForm } from '@/lib/use-api-form';
import { useSaveTenant } from './use-tenants';

type Props = { tenant?: Tenant; onSaved: (tenant: Tenant) => void };

export function TenantForm({ tenant, onSaved }: Props) {
  const saveTenant = useSaveTenant(tenant?.id);
  const { form, onSubmit } = useApiForm({
    schema: tenantInputSchema,
    defaultValues: tenant ?? {},
    saved: tenant ? 'Tenant updated' : 'Tenant added',
    save: async (input) => onSaved(await saveTenant.mutateAsync(input)),
  });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel={tenant ? 'Save changes' : 'Add tenant'}>
      <TextField form={form} name="name" label="Name" />
      <PhoneField form={form} name="phone" label="Phone" />
      <TextField form={form} name="email" label="Email" type="email" />
      <TextAreaField form={form} name="notes" label="Notes" />
    </FormBody>
  );
}
