import { type ReactNode, useState } from 'react';
import type { FieldValues } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import type { ApiForm } from '@/lib/use-api-form';

type FormDialogProps = {
  trigger: ReactNode;
  title: string;
  description?: string;
  /** The form is created fresh each time the dialog opens. */
  children: (close: () => void) => ReactNode;
};

export function FormDialog({ trigger, title, description, children }: FormDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent {...(description ? {} : { 'aria-describedby': undefined })}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <DialogBody>{children(() => setOpen(false))}</DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/** Keeps the save button in view while a long form scrolls. */
export function FormFooter({ submitLabel, pending }: { submitLabel: string; pending: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 flex justify-end gap-2 border-t bg-card px-5 py-4 sm:-mx-6 sm:px-6">
      <DialogClose asChild>
        <Button type="button" variant="outline" className="max-sm:hidden">
          Cancel
        </Button>
      </DialogClose>
      <Button type="submit" pending={pending} className="max-sm:flex-1">
        {submitLabel}
      </Button>
    </div>
  );
}

/** A separate action below a form, such as archiving the record being edited. */
export function FormExtra({ children }: { children: ReactNode }) {
  return <div className="-mx-5 border-t bg-background px-5 py-3 sm:-mx-6 sm:px-6">{children}</div>;
}

type FormBodyProps<T extends FieldValues> = ApiForm<T> & {
  submitLabel: string;
  children: ReactNode;
};

export function FormBody<T extends FieldValues>({
  form,
  onSubmit,
  submitLabel,
  children,
}: FormBodyProps<T>) {
  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {children}
      {errors.root?.message && <FormError>{errors.root.message}</FormError>}
      <FormFooter submitLabel={submitLabel} pending={isSubmitting} />
    </form>
  );
}

/** A problem with the whole form rather than one field. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-md bg-destructive-soft px-3 py-2.5 text-destructive">
      {children}
    </div>
  );
}
