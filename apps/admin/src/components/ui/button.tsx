import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { LoaderCircle } from 'lucide-react';
import { Slot } from 'radix-ui';

const buttonVariants = cva(
  "focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent text-sm font-medium whitespace-nowrap transition-colors duration-120 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** The main action of a page or form. One per view. */
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        /** Everything else worth a visible button. */
        outline: 'border-border-strong bg-card hover:border-input hover:bg-subtle',
        /** Quiet actions inside rows, menus and toolbars. */
        ghost: 'text-muted-foreground hover:bg-subtle hover:text-foreground',
        destructive: 'bg-destructive text-white hover:bg-destructive-hover',
      },
      size: {
        default: 'h-11 px-4 md:h-9 md:px-3.5',
        sm: 'h-11 px-3 md:h-8',
        icon: 'size-11 md:size-8',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type Props = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Shows a spinner and blocks clicks while something is being saved. */
    pending?: boolean;
  };

function Button({
  className,
  variant,
  size,
  asChild = false,
  pending = false,
  disabled,
  children,
  ...props
}: Props) {
  const styles = cn(buttonVariants({ variant, size, className }));
  if (asChild) {
    return (
      <Slot.Root data-slot="button" className={styles} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      data-slot="button"
      className={styles}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export { Button };
