import {
  todayIn,
  WORK_ORDER_PRIORITIES,
  WORK_ORDER_PRIORITY_LABELS,
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_STATUSES,
  type WorkOrder,
  workOrderDetailsSchema,
  workOrderInputSchema,
} from '@pms/shared';
import { type UseFormReturn, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { FormBody } from '@/components/form-dialog';
import { MoneyField, SelectField, TextAreaField, TextField } from '@/components/form-fields';
import { useProperties, useProperty } from '@/features/properties/use-properties';
import { formatStreet } from '@/lib/format';
import { useApiForm } from '@/lib/use-api-form';
import { useCreateWorkOrder, useUpdateWorkOrder } from './use-work-orders';

type DetailsFormValues = z.input<typeof workOrderDetailsSchema>;

/** Only shown for properties with several units. */
function UnitField({
  form,
  propertyId,
}: {
  form: UseFormReturn<DetailsFormValues>;
  propertyId: string;
}) {
  const { data: property } = useProperty(propertyId);
  const currentUnitId = form.formState.defaultValues?.unitId;
  if (property?.type !== 'multi_unit') return null;
  return (
    <SelectField
      form={form}
      name="unitId"
      label="Unit"
      placeholder="Whole property"
      options={property.units
        .filter((unit) => !unit.archivedAt || unit.id === currentUnitId)
        .map((unit) => ({ value: unit.id, label: unit.label }))}
    />
  );
}

function DetailsFields({
  form,
  propertyId,
}: {
  form: UseFormReturn<DetailsFormValues>;
  propertyId: string;
}) {
  const status = useWatch({ control: form.control, name: 'status' });
  return (
    <>
      {propertyId && <UnitField key={propertyId} form={form} propertyId={propertyId} />}
      <TextField
        form={form}
        name="title"
        label="What needs doing"
        placeholder="Kitchen sink leaking"
      />
      <TextAreaField form={form} name="description" label="Details" />
      <div className="grid grid-cols-2 items-start gap-4">
        <SelectField
          form={form}
          name="priority"
          label="Priority"
          options={WORK_ORDER_PRIORITIES.map((value) => ({
            value,
            label: WORK_ORDER_PRIORITY_LABELS[value],
          }))}
        />
        <SelectField
          form={form}
          name="status"
          label="Status"
          options={WORK_ORDER_STATUSES.map((value) => ({
            value,
            label: WORK_ORDER_STATUS_LABELS[value],
          }))}
        />
        <TextField form={form} name="reportedOn" label="Date reported" type="date" />
        {status === 'completed' && (
          <TextField form={form} name="completedOn" label="Date completed" type="date" />
        )}
      </div>
      <TextField form={form} name="vendorName" label="Vendor or contractor" />
      <MoneyField form={form} name="costCents" label="Cost" />
    </>
  );
}

type NewWorkOrderFormProps = {
  /** Set when adding from a property's page. */
  propertyId?: string;
  onSaved: (order: WorkOrder) => void;
};

export function NewWorkOrderForm({ propertyId, onSaved }: NewWorkOrderFormProps) {
  const createWorkOrder = useCreateWorkOrder();
  const { data: properties = [] } = useProperties();
  const { form, onSubmit } = useApiForm({
    schema: workOrderInputSchema,
    defaultValues: {
      propertyId: propertyId ?? '',
      unitId: '',
      priority: 'normal',
      status: 'open',
      reportedOn: todayIn(),
      completedOn: todayIn(),
    },
    saved: 'Work order added',
    save: async (input) => onSaved(await createWorkOrder.mutateAsync(input)),
  });
  const chosenId = useWatch({ control: form.control, name: 'propertyId' });
  return (
    <FormBody form={form} onSubmit={onSubmit} submitLabel="Add work order">
      {!propertyId && (
        <SelectField
          form={form}
          name="propertyId"
          label="Property"
          placeholder="Choose a property"
          // The chosen unit belongs to the previous property.
          onChange={() => form.setValue('unitId', '')}
          options={properties
            .filter((property) => !property.archivedAt)
            .map((property) => ({ value: property.id, label: formatStreet(property.address) }))}
        />
      )}
      {/* The new-order values include every field DetailsFields uses. */}
      <DetailsFields
        form={form as unknown as UseFormReturn<DetailsFormValues>}
        propertyId={chosenId}
      />
    </FormBody>
  );
}

type EditWorkOrderFormProps = {
  order: WorkOrder;
  /** Opens with the status already set to completed. */
  complete?: boolean;
  onSaved: () => void;
};

export function EditWorkOrderForm({ order, complete = false, onSaved }: EditWorkOrderFormProps) {
  const updateWorkOrder = useUpdateWorkOrder(order.id);
  const { form, onSubmit } = useApiForm({
    schema: workOrderDetailsSchema,
    defaultValues: {
      ...order,
      status: complete ? 'completed' : order.status,
      completedOn: order.completedOn ?? todayIn(),
    },
    saved: complete ? 'Work order completed' : 'Work order updated',
    save: async (details) => {
      await updateWorkOrder.mutateAsync(details);
      onSaved();
    },
  });
  return (
    <FormBody
      form={form}
      onSubmit={onSubmit}
      submitLabel={complete ? 'Mark completed' : 'Save changes'}
    >
      <DetailsFields form={form} propertyId={order.propertyId} />
    </FormBody>
  );
}
