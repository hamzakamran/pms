import { cn } from 'cn';
import type { Occupancy } from './occupancy';

/** Beyond this many windows a proportion reads better than a count. */
const MAX_WINDOWS = 48;

/**
 * A building drawn as its units: filled windows are leased, pale ones have a lease coming, hollow
 * ones are vacant. Always shown beside the same facts in words, so it is hidden from screen readers.
 */
export function Elevation({
  occupancy: { total, leased, upcoming },
  className,
}: {
  occupancy: Occupancy;
  className?: string;
}) {
  if (total === 0) return null;
  if (total > MAX_WINDOWS) {
    return (
      <span
        aria-hidden
        className={cn(
          'flex h-2.5 w-full max-w-40 overflow-hidden rounded-[2px] border border-sage-muted',
          className,
        )}
      >
        <span className="bg-primary" style={{ width: `${(leased / total) * 100}%` }} />
        <span className="bg-sage-muted" style={{ width: `${(upcoming / total) * 100}%` }} />
      </span>
    );
  }
  return (
    <span aria-hidden className={cn('flex flex-wrap gap-[3px]', className)}>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn(
            'h-2.5 w-[7px] rounded-[1px]',
            index < leased
              ? 'bg-primary'
              : index < leased + upcoming
                ? 'bg-sage-muted'
                : 'border border-sage-muted',
          )}
        />
      ))}
    </span>
  );
}
