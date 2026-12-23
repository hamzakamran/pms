import { cn } from 'cn';

type Option<T extends string> = { value: T; label: string; count: number };
type Props<T extends string> = {
  /** Read to screen readers, such as "Filter by status". */
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Narrows a table to one group. The counts double as a summary. */
export function FilterTabs<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'focus-ring type-meta flex h-11 shrink-0 items-center gap-1.5 rounded-md px-3 font-medium whitespace-nowrap transition-colors duration-120 max-md:focus-visible:-outline-offset-2 md:h-8 md:px-2.5',
              selected
                ? 'bg-primary-soft text-primary'
                : 'text-muted-foreground hover:bg-subtle hover:text-foreground',
            )}
          >
            {option.label}
            <span className={cn('font-normal', !selected && 'text-muted-foreground')}>
              {option.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
