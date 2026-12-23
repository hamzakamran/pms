import { X } from 'lucide-react';
import { FormDialog } from '@/components/form-dialog';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { TenantForm } from './tenant-form';
import { useTenants } from './use-tenants';

type Props = { value: string[]; onChange: (ids: string[]) => void; error?: string };

/** Chooses the people on a lease, adding new ones without leaving the form. */
export function TenantPicker({ value, onChange, error }: Props) {
  const { data: tenants = [] } = useTenants();
  const available = tenants.filter((tenant) => !tenant.archivedAt && !value.includes(tenant.id));
  return (
    <div className="grid gap-2">
      <FormField label="Tenants" error={error}>
        {(control) => (
          <NativeSelect
            {...control}
            value=""
            onChange={(event) => onChange([...value, event.target.value])}
          >
            <option value="" disabled>
              {available.length > 0 ? 'Choose a tenant to add' : 'No other tenants to choose'}
            </option>
            {available.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      {value.length > 0 && (
        <ul className="surface divide-y">
          {value.map((id) => {
            const name = tenants.find((tenant) => tenant.id === id)?.name ?? 'Loading…';
            return (
              <li key={id} className="flex items-center justify-between gap-2 pr-1 pl-3 md:py-0.5">
                <span className="min-w-0 truncate">{name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${name} from this lease`}
                  onClick={() => onChange(value.filter((other) => other !== id))}
                >
                  <X aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {/* React passes a dialog's submit event on to the form around it, which must not submit too. */}
      <div onSubmit={(event) => event.stopPropagation()}>
        <FormDialog
          title="Add tenant"
          trigger={
            <Button variant="outline" size="sm">
              Add a new person
            </Button>
          }
        >
          {(close) => (
            <TenantForm
              onSaved={(tenant) => {
                onChange([...value, tenant.id]);
                close();
              }}
            />
          )}
        </FormDialog>
      </div>
    </div>
  );
}
