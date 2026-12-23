import type { QueryKey } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { useSetArchived } from '@/lib/use-set-archived';

type Props = {
  /** API path of the record, such as /owners/123. */
  path: string;
  refresh: QueryKey[];
  archived: boolean;
  /** What is being archived, such as "property". */
  what: string;
  /** Identifies the record to screen readers when several buttons look the same. */
  name?: string;
  onDone?: () => void;
};

/** Archiving can be undone, so it doesn't ask for confirmation. */
export function ArchiveButton({ path, refresh, archived, what, name, onDone }: Props) {
  const setArchived = useSetArchived(path, refresh);
  const label = `${archived ? 'Restore' : 'Archive'} ${what}`;
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        type="button"
        variant="outline"
        aria-label={name && `${label} ${name}`}
        disabled={setArchived.isPending}
        onClick={() => setArchived.mutate(!archived, { onSuccess: onDone })}
      >
        {label}
      </Button>
      {setArchived.error && (
        <p role="alert" className="text-sm text-destructive">
          {setArchived.error.message}
        </p>
      )}
    </div>
  );
}
