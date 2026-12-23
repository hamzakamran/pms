import { type ReactNode, useId } from 'react';
import { Label } from '@/components/ui/label';

type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string };
type Props = {
  label: string;
  /** Explains what to enter, below the input. */
  hint?: string;
  error?: string;
  children: (control: ControlProps) => ReactNode;
};

/** Connects a label and error message to any input. */
export function FormField({ label, hint, error, children }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ');
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
      })}
      {hint && (
        <p id={hintId} className="type-meta text-pretty text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="type-meta text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
