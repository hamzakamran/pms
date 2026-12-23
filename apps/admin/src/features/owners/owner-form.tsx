import {
  type Owner,
  OWNER_RELATIONSHIP_LABELS,
  OWNER_RELATIONSHIPS,
  OWNER_TYPE_LABELS,
  OWNER_TYPES,
  ownerInputSchema,
} from '@pms/shared';
import { useWatch } from 'react-hook-form';
import { FormBody } from '@/components/form-dialog';
import { PhoneField, SelectField, StateField, TextField } from '@/components/form-fields';
import { useApiForm } from '@/lib/use-api-form';
import { useSaveOwner } from './use-owners';

type Props = { owner?: Owner; onSaved: (owner: Owner) => void };

export function OwnerForm({ owner, onSaved }: Props) {
  const saveOwner = useSaveOwner(owner?.id);
  const { form, onSubmit } = useApiForm({
    schema: ownerInputSchema,
    defaultValues: owner ?? { type: 'llc', relationship: 'family' },
    saved: owner ? 'Owner updated' : 'Owner added',
    save: async (input) => onSaved(await saveOwner.mutateAsync(input)),
  });
  const type = useWatch({ control: form.control, name: 'type' });

  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel={owner ? 'Save changes' : 'Add owner'}>
      <SelectField
        form={form}
        name="type"
        label="Type"
        options={OWNER_TYPES.map((value) => ({ value, label: OWNER_TYPE_LABELS[value] }))}
      />
      <TextField form={form} name="name" label={type === 'llc' ? 'LLC name' : 'Name'} />
      <SelectField
        form={form}
        name="relationship"
        label="Belongs to"
        options={OWNER_RELATIONSHIPS.map((value) => ({
          value,
          label: OWNER_RELATIONSHIP_LABELS[value],
        }))}
      />
      {type === 'llc' && (
        <>
          <TextField form={form} name="ein" label="EIN" placeholder="12-3456789" />
          <StateField form={form} name="formationState" label="State formed in" />
          <TextField form={form} name="formationDate" label="Date formed" type="date" />
          <TextField form={form} name="registeredAgent" label="Registered agent" />
          <TextField form={form} name="nextFilingDate" label="Next annual filing due" type="date" />
        </>
      )}
      <TextField form={form} name="email" label="Email" type="email" />
      <PhoneField form={form} name="phone" label="Phone" />
    </FormBody>
  );
}
