import {
  adjustmentInputSchema,
  type LedgerEntry,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  paymentInputSchema,
  todayIn,
} from '@pms/shared';
import { FormBody } from '@/components/form-dialog';
import { MoneyField, SelectField, TextField } from '@/components/form-fields';
import { useSaveLedgerEntry } from '@/features/leases/use-leases';
import { useApiForm } from '@/lib/use-api-form';

type PaymentFormProps = {
  leaseId: string;
  entry?: LedgerEntry;
  /** Filled in as the amount of a new payment. */
  owedCents?: number;
  onSaved: () => void;
};

export function PaymentForm({ leaseId, entry, owedCents = 0, onSaved }: PaymentFormProps) {
  const saveEntry = useSaveLedgerEntry(leaseId, entry?.id);
  const { form, onSubmit } = useApiForm({
    schema: paymentInputSchema,
    defaultValues: {
      type: 'payment',
      date: entry?.date ?? todayIn(),
      amountCents: entry?.amountCents ?? (owedCents > 0 ? owedCents : undefined),
      method: entry?.method,
      reference: entry?.reference,
    },
    saved: entry ? 'Payment updated' : 'Payment recorded',
    save: async (input) => {
      await saveEntry.mutateAsync(input);
      onSaved();
    },
  });
  return (
    <FormBody
      form={form}
      onSubmit={onSubmit}
      submitLabel={entry ? 'Save changes' : 'Record payment'}
    >
      <MoneyField form={form} name="amountCents" label="Amount" />
      <TextField form={form} name="date" label="Date received" type="date" />
      <SelectField
        form={form}
        name="method"
        label="Paid by"
        placeholder="Choose a method"
        options={PAYMENT_METHODS.map((value) => ({ value, label: PAYMENT_METHOD_LABELS[value] }))}
      />
      <TextField form={form} name="reference" label="Check number or reference" />
    </FormBody>
  );
}

type AdjustmentFormProps = { leaseId: string; entry?: LedgerEntry; onSaved: () => void };

export function AdjustmentForm({ leaseId, entry, onSaved }: AdjustmentFormProps) {
  const saveEntry = useSaveLedgerEntry(leaseId, entry?.id);
  const { form, onSubmit } = useApiForm({
    schema: adjustmentInputSchema,
    defaultValues: {
      type: entry?.type === 'credit' ? 'credit' : 'charge',
      date: entry?.date ?? todayIn(),
      amountCents: entry?.amountCents,
      description: entry?.description,
    },
    saved: entry ? 'Ledger updated' : 'Added to ledger',
    save: async (input) => {
      await saveEntry.mutateAsync(input);
      onSaved();
    },
  });
  return (
    <FormBody
      form={form}
      onSubmit={onSubmit}
      submitLabel={entry ? 'Save changes' : 'Add to ledger'}
    >
      <SelectField
        form={form}
        name="type"
        label="Type"
        options={[
          { value: 'charge', label: 'Charge: the tenants owe more' },
          { value: 'credit', label: 'Credit: the tenants owe less' },
        ]}
      />
      <TextField
        form={form}
        name="description"
        label="What it's for"
        placeholder="Late fee, utilities, opening balance"
      />
      <MoneyField form={form} name="amountCents" label="Amount" />
      <TextField form={form} name="date" label="Date" type="date" />
    </FormBody>
  );
}
