import { type Unit, unitInputSchema } from '@pms/shared';
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';
import { FormBody } from '@/components/form-dialog';
import { NumberField, TextField } from '@/components/form-fields';
import { useApiForm } from '@/lib/use-api-form';
import { useSaveUnit } from './use-properties';

type UnitSizeFieldsProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  names: Record<'bedrooms' | 'bathrooms' | 'squareFeet', FieldPath<T>>;
};

export function UnitSizeFields<T extends FieldValues>({ form, names }: UnitSizeFieldsProps<T>) {
  return (
    <div className="grid grid-cols-3 items-start gap-4">
      <NumberField form={form} name={names.bedrooms} label="Bedrooms" />
      <NumberField form={form} name={names.bathrooms} label="Bathrooms" />
      <NumberField form={form} name={names.squareFeet} label="Sq ft" />
    </div>
  );
}

type Props = { propertyId: string; unit?: Unit; showLabel: boolean; onSaved: () => void };

export function UnitForm({ propertyId, unit, showLabel, onSaved }: Props) {
  const saveUnit = useSaveUnit(propertyId, unit?.id);
  const { form, onSubmit } = useApiForm({
    schema: unitInputSchema,
    defaultValues: unit ?? {},
    saved: !unit ? 'Unit added' : showLabel ? 'Unit updated' : 'Home updated',
    save: async (input) => {
      await saveUnit.mutateAsync(input);
      onSaved();
    },
  });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel={unit ? 'Save changes' : 'Add unit'}>
      {showLabel && <TextField form={form} name="label" label="Unit name or number" />}
      <UnitSizeFields
        form={form}
        names={{ bedrooms: 'bedrooms', bathrooms: 'bathrooms', squareFeet: 'squareFeet' }}
      />
    </FormBody>
  );
}
