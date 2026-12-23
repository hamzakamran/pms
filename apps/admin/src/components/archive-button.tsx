import { Archive, ArchiveRestore, Ellipsis } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { showToast } from '@/lib/toast';
import { type ArchiveTarget, useSetArchived } from '@/lib/use-set-archived';

type Props = ArchiveTarget & {
  archived: boolean;
  /** Identifies the record to screen readers when several buttons look the same. */
  name?: string;
  onDone?: () => void;
};

/** Archiving can be undone, so it doesn't ask for confirmation. */
export function ArchiveButton({ archived, name, onDone, ...target }: Props) {
  const setArchived = useSetArchived(target);
  const label = `${archived ? 'Restore' : 'Archive'} ${target.what}`;
  const Icon = archived ? ArchiveRestore : Archive;
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        type="button"
        variant={archived ? 'outline' : 'ghost'}
        className={archived ? undefined : '-ml-3'}
        aria-label={name && `${label} ${name}`}
        pending={setArchived.isPending}
        onClick={() => setArchived.mutate(!archived, { onSuccess: onDone })}
      >
        {!setArchived.isPending && <Icon aria-hidden />}
        {label}
      </Button>
      {setArchived.error && (
        <p role="alert" className="type-meta text-destructive">
          {setArchived.error.message}
        </p>
      )}
    </div>
  );
}

/** For a record's page header: archiving sits in a menu, restoring is a plain button. */
export function ArchiveMenu({ archived, ...target }: Omit<Props, 'name' | 'onDone'>) {
  const setArchived = useSetArchived(target);
  if (archived) return <ArchiveButton archived {...target} />;
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="md:size-9"
          aria-label="More actions"
          pending={setArchived.isPending}
        >
          {!setArchived.isPending && <Ellipsis aria-hidden />}
        </Button>
      </MenuTrigger>
      <MenuContent align="end">
        <MenuItem
          onSelect={() =>
            setArchived.mutate(true, {
              onError: (error) => showToast(error.message, { tone: 'error' }),
            })
          }
        >
          <Archive aria-hidden />
          Archive {target.what}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
