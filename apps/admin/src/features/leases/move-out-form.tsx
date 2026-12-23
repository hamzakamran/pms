import {
  buildAccount,
  type LeaseDetail,
  type MoveOutInput,
  moveOutInputSchema,
  todayIn,
} from '@pms/shared';
import { X } from 'lucide-react';
import { type DefaultValues, useFieldArray, useWatch } from 'react-hook-form';
import { FormBody } from '@/components/form-dialog';
import { MoneyField, TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/format';
import { useApiForm } from '@/lib/use-api-form';
import { useSaveMoveOut } from './use-leases';

const cents = (value: number | undefined) => (Number.isFinite(value) ? (value ?? 0) : 0);

function settle(lease: LeaseDetail, moveOut: MoveOutInput) {
  const tenancy = lease.tenancy.map((item) =>
    item.id === lease.id ? { ...item, moveOut, lastDay: moveOut.moveOutDate } : item,
  );
  const { balanceCents } = buildAccount(tenancy, lease.entries, todayIn());
  const deductionCents = moveOut.deductions.reduce((sum, item) => sum + item.amountCents, 0);
  return {
    balanceCents,
    deductionCents,
    rentCents: balanceCents - deductionCents + lease.depositCents - moveOut.depositReturnedCents,
  };
}

function Row({ label, amountCents }: { label: string; amountCents: number }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd>{formatMoney(amountCents)}</dd>
    </div>
  );
}

/** Works out what is left to pay or return while the form is being filled in. */
function Settlement({ lease, moveOut }: { lease: LeaseDetail; moveOut: MoveOutInput }) {
  const { balanceCents, deductionCents, rentCents } = settle(lease, moveOut);
  return (
    <div aria-live="polite" className="grid gap-2.5 rounded-md bg-primary-soft px-3 py-2.5">
      <dl className="grid gap-1">
        <Row
          label={rentCents < 0 ? 'Rent paid ahead' : 'Unpaid rent and charges'}
          amountCents={Math.abs(rentCents)}
        />
        <Row label="Deductions" amountCents={deductionCents} />
        <Row label="Deposit held" amountCents={lease.depositCents} />
        <Row label="Deposit returned" amountCents={moveOut.depositReturnedCents} />
      </dl>
      <p className="border-t border-sage-muted pt-2.5 font-medium">
        {balanceCents === 0 && 'Everything is settled.'}
        {balanceCents > 0 && `The tenants still owe ${formatMoney(balanceCents)}.`}
        {balanceCents < 0 &&
          `${formatMoney(-balanceCents)} is still to be returned to the tenants.`}
      </p>
    </div>
  );
}

export function MoveOutForm({ lease, onSaved }: { lease: LeaseDetail; onSaved: () => void }) {
  const saveMoveOut = useSaveMoveOut(lease.id);
  const defaultValues: DefaultValues<MoveOutInput> = lease.moveOut ?? {
    moveOutDate: todayIn(),
    deductions: [],
  };
  const { form, onSubmit } = useApiForm({
    schema: moveOutInputSchema,
    defaultValues,
    saved: lease.moveOut ? 'Move-out updated' : 'Move-out recorded',
    save: async (input) => {
      await saveMoveOut.mutateAsync(input);
      onSaved();
    },
  });
  const { control } = form;
  const deductions = useFieldArray({ control, name: 'deductions' });
  const values = useWatch({ control });

  return (
    <FormBody
      form={form}
      onSubmit={onSubmit}
      submitLabel={lease.moveOut ? 'Save changes' : 'Record move-out'}
    >
      <TextField form={form} name="moveOutDate" label="Move-out date" type="date" />
      <TextField
        form={form}
        name="rentThroughDate"
        label="Charge rent through"
        type="date"
        hint="Leave blank to stop rent on the move-out date. A partial month is charged by the day."
      />
      <fieldset className="grid gap-3">
        <legend className="type-meta mb-1 font-medium">Deductions</legend>
        <p className="type-meta text-muted-foreground">
          Costs such as cleaning or repairs. Unpaid rent is already counted.
        </p>
        {deductions.fields.map((field, index) => (
          <div key={field.id} className="grid grid-cols-[1fr_7rem_auto] items-start gap-2">
            <TextField form={form} name={`deductions.${index}.reason`} label="Reason" />
            <MoneyField form={form} name={`deductions.${index}.amountCents`} label="Amount" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-6 md:mt-6.5"
              aria-label={`Remove deduction ${index + 1}`}
              onClick={() => deductions.remove(index)}
            >
              <X aria-hidden />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          // The amount starts empty, which the form's types can't express.
          onClick={() => deductions.append({ reason: '' } as MoveOutInput['deductions'][number])}
        >
          Add deduction
        </Button>
      </fieldset>
      <MoneyField
        form={form}
        name="depositReturnedCents"
        label="Deposit returned"
        hint="Enter 0 if nothing has been returned yet. You can update this later."
      />
      {values.moveOutDate && (
        <Settlement
          lease={lease}
          moveOut={{
            moveOutDate: values.moveOutDate,
            rentThroughDate: values.rentThroughDate || undefined,
            deductions: (values.deductions ?? []).map((item) => ({
              reason: item?.reason ?? '',
              amountCents: cents(item?.amountCents),
            })),
            depositReturnedCents: cents(values.depositReturnedCents),
          }}
        />
      )}
    </FormBody>
  );
}
