import { zodResolver } from '@hookform/resolvers/zod';
import {
  type DefaultValues,
  type FieldValues,
  type Resolver,
  useForm,
  type UseFormReturn,
} from 'react-hook-form';
import type { z } from 'zod';
import { applyApiError } from './form-errors';
import { showToast } from './toast';

/** Empty inputs hold '', but the shared schemas expect optional fields to be missing. */
function dropBlanks(value: unknown): unknown {
  if (typeof value === 'string') return value.trim() === '' ? undefined : value;
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, dropBlanks(item)]));
}

type Options<Input extends FieldValues, Output> = {
  schema: z.ZodType<Output, Input>;
  defaultValues: DefaultValues<Input>;
  /** Receives validated data. Errors it throws are shown on the form. */
  save: (data: Output) => Promise<unknown>;
  /** Confirms the save, such as "Payment recorded". */
  saved: string;
};

export type ApiForm<Input extends FieldValues> = {
  form: UseFormReturn<Input>;
  onSubmit: (event: React.FormEvent) => void;
};

/** A form checked with the same schema the API uses. */
export function useApiForm<Input extends FieldValues, Output>({
  schema,
  defaultValues,
  save,
  saved,
}: Options<Input, Output>): ApiForm<Input> {
  const validate = zodResolver(schema) as unknown as Resolver<Input>;
  const form = useForm<Input>({
    defaultValues,
    resolver: (values, context, options) => validate(dropBlanks(values) as Input, context, options),
  });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save(schema.parse(dropBlanks(values)));
      showToast(saved);
    } catch (error) {
      applyApiError(error, form.setError);
    }
  });
  return { form, onSubmit };
}
