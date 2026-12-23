import {
  addDays,
  type Lease,
  type LeaseDetail,
  leaseInputSchema,
  type LeaseTerms,
  leaseTermsSchema,
  nextMonth,
  type PropertyDetail,
  rentCharges,
  todayIn,
  withDay,
  yearLater,
} from '@pms/shared';
import { useController, type UseFormReturn, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { FormBody } from '@/components/form-dialog';
import { MoneyField, NumberField, SelectField, TextField } from '@/components/form-fields';
import { TenantPicker } from '@/features/tenants/tenant-picker';
import { formatDate, formatMoney, ordinal } from '@/lib/format';
import { useApiForm } from '@/lib/use-api-form';
import { useCreateLease, useRenewLease, useUpdateLease } from './use-leases';

type TermsFormValues = z.input<typeof leaseTermsSchema>;

const thisMonth = () => withDay(todayIn(), 1);

/** Shows what the terms add up to, since a partial first month is charged by the day. */
function FirstRent({ terms }: { terms: Partial<TermsFormValues> }) {
  const { startDate, endDate, rentCents, dueDay } = terms;
  if (!startDate || !rentCents || !dueDay || !Number.isInteger(dueDay) || dueDay > 28) return null;
  if (dueDay < 1) return null;
  const [first] = rentCharges(
    { startDate, rentCents, dueDay },
    { lastDay: endDate || null, dueBy: addDays(startDate, 31) },
  );
  if (!first) return null;
  return (
    <p className="rounded-md bg-primary-soft px-3 py-2.5 text-pretty">
      First rent: {formatMoney(first.amountCents)} due {formatDate(first.dueDate)}, covering{' '}
      {formatDate(first.from)} to {formatDate(first.to)}. After that, {formatMoney(rentCents)} is
      due on the {ordinal(dueDay)} of each month.
    </p>
  );
}

function TermsFields({ form }: { form: UseFormReturn<TermsFormValues> }) {
  const { control } = form;
  const tenants = useController({ control, name: 'tenantIds' });
  const [startDate, endDate, rentCents, dueDay] = useWatch({
    control,
    name: ['startDate', 'endDate', 'rentCents', 'dueDay'],
  });
  const startedEarlier = Boolean(startDate) && startDate < thisMonth();
  return (
    <>
      <TenantPicker
        value={tenants.field.value}
        onChange={tenants.field.onChange}
        error={tenants.fieldState.error?.message}
      />
      <TextField form={form} name="startDate" label="Start date" type="date" />
      <TextField
        form={form}
        name="endDate"
        label="End date"
        type="date"
        hint="Leave blank for month to month."
      />
      <div className="grid grid-cols-2 items-start gap-4">
        <MoneyField form={form} name="rentCents" label="Monthly rent" />
        <MoneyField form={form} name="depositCents" label="Deposit held" />
        <NumberField form={form} name="dueDay" label="Rent due day" hint="1 to 28" />
        <NumberField form={form} name="graceDays" label="Grace days" hint="Before rent is late" />
      </div>
      {startedEarlier ? (
        <TextField
          form={form}
          name="rentTrackedFrom"
          label="Track rent from"
          type="date"
          hint="Rent due before this date counts as already settled. Leave blank to track from the start of the lease."
        />
      ) : (
        <FirstRent terms={{ startDate, endDate, rentCents, dueDay }} />
      )}
    </>
  );
}

/** The tracking date only means something when it falls after the lease started. */
const cleanTerms = <T extends LeaseTerms>(terms: T): T =>
  terms.rentTrackedFrom && terms.rentTrackedFrom <= terms.startDate
    ? { ...terms, rentTrackedFrom: undefined }
    : terms;

type NewLeaseFormProps = { property: PropertyDetail; onSaved: (lease: LeaseDetail) => void };

export function NewLeaseForm({ property, onSaved }: NewLeaseFormProps) {
  const createLease = useCreateLease();
  const units = property.units.filter((unit) => !unit.archivedAt);
  const { form, onSubmit } = useApiForm({
    schema: leaseInputSchema,
    defaultValues: {
      unitId: units.length === 1 ? units[0]?.id : '',
      tenantIds: [],
      dueDay: 1,
      graceDays: 5,
      rentTrackedFrom: thisMonth(),
    },
    saved: 'Lease added',
    save: async (input) => onSaved(await createLease.mutateAsync(cleanTerms(input))),
  });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel="Add lease">
      {property.type === 'multi_unit' && (
        <SelectField
          form={form}
          name="unitId"
          label="Unit"
          placeholder="Choose a unit"
          options={units.map((unit) => ({ value: unit.id, label: unit.label }))}
        />
      )}
      {/* The new-lease values include every field TermsFields uses. */}
      <TermsFields form={form as unknown as UseFormReturn<TermsFormValues>} />
    </FormBody>
  );
}

export function EditLeaseForm({ lease, onSaved }: { lease: Lease; onSaved: () => void }) {
  const updateLease = useUpdateLease(lease.id);
  const { form, onSubmit } = useApiForm({
    schema: leaseTermsSchema,
    defaultValues: lease,
    saved: 'Lease updated',
    save: async (terms) => {
      await updateLease.mutateAsync(cleanTerms(terms));
      onSaved();
    },
  });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel="Save changes">
      <TermsFields form={form} />
    </FormBody>
  );
}

function renewalTerms({ tenantIds, endDate, rentCents, depositCents, dueDay, graceDays }: Lease) {
  const startDate = endDate ? addDays(endDate, 1) : nextMonth(thisMonth());
  return {
    tenantIds,
    startDate,
    endDate: endDate && yearLater(startDate),
    rentCents,
    depositCents,
    dueDay,
    graceDays,
  };
}

type RenewLeaseFormProps = { lease: Lease; onSaved: (renewal: LeaseDetail) => void };

export function RenewLeaseForm({ lease, onSaved }: RenewLeaseFormProps) {
  const renewLease = useRenewLease(lease.id);
  const { form, onSubmit } = useApiForm({
    schema: leaseTermsSchema,
    defaultValues: renewalTerms(lease),
    saved: 'Lease renewed',
    save: async (terms) => onSaved(await renewLease.mutateAsync(cleanTerms(terms))),
  });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel="Renew lease">
      <TermsFields form={form} />
    </FormBody>
  );
}
