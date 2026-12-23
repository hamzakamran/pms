import {
  addDays,
  INSURANCE_TYPE_LABELS,
  INSURANCE_TYPES,
  type Policy,
  policyTermsSchema,
  yearLater,
} from '@pms/shared';
import { FormBody } from '@/components/form-dialog';
import { MoneyField, SelectField, TextAreaField, TextField } from '@/components/form-fields';
import { useApiForm } from '@/lib/use-api-form';
import { useSavePolicy } from './use-insurance';

type Props = {
  propertyId: string;
  policy?: Policy;
  /** Adds next year's policy, starting from the details of `policy`, instead of editing it. */
  renew?: boolean;
  onSaved: () => void;
};

/** Policies usually renew on the day the old one ends, for a year. */
const renewalDates = ({ endDate }: Policy) => ({
  startDate: endDate,
  endDate: addDays(yearLater(endDate), 1),
});

export function PolicyForm({ propertyId, policy, renew = false, onSaved }: Props) {
  const savePolicy = useSavePolicy(propertyId, renew ? undefined : policy?.id);
  const { form, onSubmit } = useApiForm({
    schema: policyTermsSchema,
    defaultValues: policy
      ? { ...policy, ...(renew && renewalDates(policy)) }
      : { type: 'landlord' as const },
    saved: renew ? 'Policy renewed' : policy ? 'Policy updated' : 'Policy added',
    save: async (terms) => {
      await savePolicy.mutateAsync(terms);
      onSaved();
    },
  });
  const submitLabel = renew ? 'Add renewal' : policy ? 'Save changes' : 'Add policy';
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel={submitLabel}>
      <SelectField
        form={form}
        name="type"
        label="Type"
        options={INSURANCE_TYPES.map((value) => ({ value, label: INSURANCE_TYPE_LABELS[value] }))}
      />
      <TextField form={form} name="insurer" label="Insurance company" />
      <TextField form={form} name="policyNumber" label="Policy number" />
      <div className="grid grid-cols-2 items-start gap-4">
        <TextField form={form} name="startDate" label="Start date" type="date" />
        <TextField form={form} name="endDate" label="End date" type="date" />
        <MoneyField form={form} name="coverageCents" label="Coverage" />
        <MoneyField form={form} name="deductibleCents" label="Deductible" />
      </div>
      <MoneyField form={form} name="annualPremiumCents" label="Yearly premium" />
      <TextAreaField
        form={form}
        name="agentContact"
        label="Agent"
        hint="Name, phone and email, for claims and renewals."
      />
    </FormBody>
  );
}
