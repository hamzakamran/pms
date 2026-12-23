import * as React from 'react';
import { cn } from 'cn';
import { controlStyles } from './control';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(controlStyles, 'field-sizing-content min-h-20 py-2', className)}
      {...props}
    />
  );
}

export { Textarea };
