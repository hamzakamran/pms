import { formatPhone, STATE_CODES, STATE_NAMES, toPhoneDigits } from '@pms/shared';
import { type ComponentProps, useState } from 'react';
import {
  type FieldPath,
  type FieldValues,
  useController,
  type UseFormReturn,
} from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { formatMoney } from '@/lib/format';
import { caretAfter, formatTypedMoney, parseCents } from '@/lib/money-input';
import { FormField } from './form-field';

type FieldProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: FieldPath<T>;
  label: string;
  hint?: string;
};

function useFieldError<T extends FieldValues>({
  form,
  name,
}: Pick<FieldProps<T>, 'form' | 'name'>) {
  return form.getFieldState(name, form.formState).error?.message;
}

type TextFieldProps<T extends FieldValues> = FieldProps<T> &
  Omit<ComponentProps<typeof Input>, 'form' | 'name'>;

export function TextField<T extends FieldValues>({
  form,
  name,
  label,
  hint,
  ...props
}: TextFieldProps<T>) {
  const error = useFieldError({ form, name });
  return (
    <FormField label={label} hint={hint} error={error}>
      {(control) => <Input autoComplete="off" {...props} {...control} {...form.register(name)} />}
    </FormField>
  );
}

const typedPhoneDigits = (text: string) => toPhoneDigits(text).slice(0, 10);

/** Adds the dashes as you type. The form holds only the digits. */
export function PhoneField<T extends FieldValues>({ form, name, label, hint }: FieldProps<T>) {
  const { field, fieldState } = useController({ control: form.control, name });
  return (
    <FormField label={label} hint={hint} error={fieldState.error?.message}>
      {(control) => (
        <Input
          {...control}
          ref={field.ref}
          name={field.name}
          type="tel"
          autoComplete="off"
          placeholder="512-555-0101"
          value={formatPhone(field.value ?? '')}
          onBlur={field.onBlur}
          onChange={({ target }) => {
            const digits = typedPhoneDigits(target.value);
            const beforeCaret = target.value.slice(0, target.selectionStart ?? undefined);
            const caret = formatPhone(typedPhoneDigits(beforeCaret)).length;
            // Formatting here, before React renders, keeps the caret from jumping to the end.
            target.value = formatPhone(digits);
            target.setSelectionRange(caret, caret);
            field.onChange(digits);
          }}
        />
      )}
    </FormField>
  );
}

export function TextAreaField<T extends FieldValues>({ form, name, label, hint }: FieldProps<T>) {
  const error = useFieldError({ form, name });
  return (
    <FormField label={label} hint={hint} error={error}>
      {(control) => <Textarea {...control} {...form.register(name)} />}
    </FormField>
  );
}

type SelectFieldProps<T extends FieldValues> = FieldProps<T> & {
  options: { value: string; label: string }[];
  /** Shown first when nothing is chosen yet. */
  placeholder?: string;
  /** Runs after the form has the new value. */
  onChange?: () => void;
};

export function SelectField<T extends FieldValues>({
  form,
  name,
  label,
  hint,
  options,
  placeholder,
  onChange,
}: SelectFieldProps<T>) {
  const error = useFieldError({ form, name });
  return (
    <FormField label={label} hint={hint} error={error}>
      {(control) => (
        <NativeSelect {...control} {...form.register(name, { onChange })}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      )}
    </FormField>
  );
}

const stateOptions = STATE_CODES.map((value) => ({ value, label: STATE_NAMES[value] }));

export function StateField<T extends FieldValues>(props: FieldProps<T>) {
  return <SelectField {...props} options={stateOptions} placeholder="Choose a state" />;
}

type ParsedNumberFieldProps<T extends FieldValues> = FieldProps<T> & {
  /** Returns NaN for text that isn't a number, which the schema then rejects. */
  parse: (text: string) => number;
  format: (value: number) => string;
  /** Tidies the text on every keystroke. */
  formatTyped?: (text: string) => string;
  placeholder?: string;
};

/** Keeps what was typed on screen while the form holds a number, or nothing when empty. */
function ParsedNumberField<T extends FieldValues>({
  form,
  name,
  label,
  hint,
  parse,
  format,
  formatTyped,
  placeholder,
}: ParsedNumberFieldProps<T>) {
  const { field, fieldState } = useController({ control: form.control, name });
  const [text, setText] = useState(() =>
    typeof field.value === 'number' ? format(field.value) : '',
  );
  return (
    <FormField label={label} hint={hint} error={fieldState.error?.message}>
      {(control) => (
        <Input
          {...control}
          ref={field.ref}
          name={field.name}
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          onBlur={() => {
            if (formatTyped && Number.isFinite(field.value)) setText(format(field.value));
            field.onBlur();
          }}
          onChange={({ target }) => {
            const next = formatTyped ? formatTyped(target.value) : target.value;
            if (next !== target.value) {
              const caret = caretAfter(target.value, target.selectionStart, next);
              // Formatting here, before React renders, keeps the caret from jumping to the end.
              target.value = next;
              target.setSelectionRange(caret, caret);
            }
            setText(next);
            field.onChange(next.trim() === '' ? undefined : parse(next.replace(/[\s,$]/g, '')));
          }}
        />
      )}
    </FormField>
  );
}

export function NumberField<T extends FieldValues>(props: FieldProps<T>) {
  return <ParsedNumberField {...props} parse={Number} format={String} />;
}

/** Shown as $1,234 or $1,234.50, stored in whole cents. */
export function MoneyField<T extends FieldValues>(props: FieldProps<T>) {
  return (
    <ParsedNumberField
      {...props}
      parse={parseCents}
      format={formatMoney}
      formatTyped={formatTypedMoney}
      placeholder="$0"
    />
  );
}
