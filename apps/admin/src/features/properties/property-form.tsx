import {
  MAX_NEW_UNITS,
  PROPERTY_TYPE_LABELS,
  PROPERTY_TYPES,
  type PropertyDetail,
  propertyInputSchema,
  SINGLE_FAMILY_UNIT_LABEL,
  unitInputSchema,
} from '@pms/shared';
import { type UseFormReturn, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormBody } from '@/components/form-dialog';
import {
  MoneyField,
  NumberField,
  SelectField,
  StateField,
  TextAreaField,
  TextField,
} from '@/components/form-fields';
import { useOwners } from '@/features/owners/use-owners';
import { useApiForm } from '@/lib/use-api-form';
import { UnitSizeFields } from './unit-form';
import { useCreateProperty, useUpdateProperty } from './use-properties';

type PropertyFormValues = z.input<typeof propertyInputSchema>;

function PropertyFields({ form }: { form: UseFormReturn<PropertyFormValues> }) {
  const { data: owners = [] } = useOwners();
  const type = useWatch({ control: form.control, name: 'type' });
  const currentOwnerId = form.formState.defaultValues?.ownerId;
  return (
    <>
      <SelectField
        form={form}
        name="ownerId"
        label="Owner"
        placeholder="Choose an owner"
        options={owners
          .filter((owner) => !owner.archivedAt || owner.id === currentOwnerId)
          .map((owner) => ({ value: owner.id, label: owner.name }))}
      />
      <TextField form={form} name="address.line1" label="Street address" />
      <TextField form={form} name="address.line2" label="Apartment, suite or building" />
      <TextField form={form} name="address.city" label="City" />
      <div className="grid grid-cols-2 items-start gap-4">
        <StateField form={form} name="address.state" label="State" />
        <TextField form={form} name="address.zip" label="ZIP code" inputMode="numeric" />
      </div>
      {type === 'multi_unit' && (
        <TextField form={form} name="nickname" label="Nickname" maxLength={100} />
      )}
      <div className="grid grid-cols-2 items-start gap-4">
        <TextField form={form} name="purchaseDate" label="Purchase date" type="date" />
        <MoneyField form={form} name="purchasePriceCents" label="Purchase price" />
      </div>
      <NumberField form={form} name="yearBuilt" label="Year built" />
      <TextAreaField form={form} name="notes" label="Notes" />
    </>
  );
}

const typeOptions = PROPERTY_TYPES.map((value) => ({ value, label: PROPERTY_TYPE_LABELS[value] }));

const newPropertySchema = propertyInputSchema.extend({
  unitCount: z
    .number('Enter the number of units')
    .int('Enter a whole number')
    .min(1, 'Enter at least 1')
    .max(MAX_NEW_UNITS, `Enter ${MAX_NEW_UNITS} or fewer`),
  home: unitInputSchema.omit({ label: true }),
});

type NewPropertyFormProps = { ownerId?: string; onSaved: (property: PropertyDetail) => void };

export function NewPropertyForm({ ownerId = '', onSaved }: NewPropertyFormProps) {
  const createProperty = useCreateProperty();
  const { form, onSubmit } = useApiForm({
    schema: newPropertySchema,
    defaultValues: { ownerId, type: 'single_family', unitCount: 2, home: {} },
    saved: 'Property added',
    save: async ({ unitCount, home, ...property }) => {
      const units =
        property.type === 'single_family'
          ? [{ ...home, label: SINGLE_FAMILY_UNIT_LABEL }]
          : Array.from({ length: unitCount }, (_, index) => ({ label: `Unit ${index + 1}` }));
      onSaved(await createProperty.mutateAsync({ ...property, units }));
    },
  });
  const type = useWatch({ control: form.control, name: 'type' });

  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel="Add property">
      <SelectField form={form} name="type" label="Type" options={typeOptions} />
      {type === 'multi_unit' && (
        <NumberField form={form} name="unitCount" label="Number of units" />
      )}
      {/* The new-property values include every field PropertyFields uses. */}
      <PropertyFields form={form as unknown as UseFormReturn<PropertyFormValues>} />
      {type === 'single_family' && (
        <UnitSizeFields
          form={form}
          names={{
            bedrooms: 'home.bedrooms',
            bathrooms: 'home.bathrooms',
            squareFeet: 'home.squareFeet',
          }}
        />
      )}
    </FormBody>
  );
}

type EditPropertyFormProps = { property: PropertyDetail; onSaved: () => void };

export function EditPropertyForm({ property, onSaved }: EditPropertyFormProps) {
  const updateProperty = useUpdateProperty(property.id);
  const { form, onSubmit } = useApiForm({
    schema: propertyInputSchema,
    defaultValues: property,
    saved: 'Property updated',
    save: async (input) => {
      await updateProperty.mutateAsync(input);
      onSaved();
    },
  });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel="Save changes">
      <SelectField form={form} name="type" label="Type" options={typeOptions} />
      <PropertyFields form={form} />
    </FormBody>
  );
}
