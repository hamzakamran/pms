import * as React from 'react';
import { cn } from 'cn';
import { ChevronDown } from 'lucide-react';
import { controlStyles } from './control';

function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <div data-slot="native-select-wrapper" className="relative w-full">
      <select
        data-slot="native-select"
        className={cn(controlStyles, 'h-11 appearance-none truncate py-1 pr-9 md:h-9', className)}
        {...props}
      />
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
    </div>
  );
}

export { NativeSelect };
