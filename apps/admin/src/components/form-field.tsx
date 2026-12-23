import { type ReactNode, useId } from 'react';
import { Label } from '@/components/ui/label';

type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string };
type Props = { label: string; error?: string; children: (control: ControlProps) => ReactNode };

/** Connects a label and error message to any input. */
export function FormField({ label, error, children }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
