import * as React from 'react';
import { cn } from 'cn';
import { controlStyles } from './control';

function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        controlStyles,
        'h-11 py-1 selection:bg-primary selection:text-primary-foreground file:mr-3 file:inline-flex file:h-7 file:rounded-sm file:border-0 file:bg-subtle file:px-2.5 file:text-sm file:font-medium file:text-foreground md:h-9',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
