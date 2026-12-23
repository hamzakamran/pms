import { cn } from 'cn';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

const PAGE_SIZE = 25;

/** Where a cell goes in the stacked rows shown on phones: two lines, with room for a button. */
const PHONE_SLOTS = {
  title: 'max-md:col-start-1 max-md:row-start-1',
  /** A title with its own second line, instead of a separate `meta` cell. */
  tallTitle: 'max-md:col-start-1 max-md:row-span-2 max-md:row-start-1',
  meta: 'max-md:type-meta max-md:col-start-1 max-md:row-start-2 max-md:text-muted-foreground',
  side: 'max-md:col-start-2 max-md:row-start-1 max-md:pl-3 max-md:text-right',
  aside:
    'max-md:type-meta max-md:col-start-2 max-md:row-start-2 max-md:pl-3 max-md:text-right max-md:text-muted-foreground',
  action:
    'max-md:col-start-3 max-md:row-span-2 max-md:row-start-1 max-md:-mr-2 max-md:self-center max-md:pl-2',
  below: 'max-md:col-span-3 max-md:row-start-3 max-md:pt-3',
  hidden: 'max-md:hidden',
};

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  phone: keyof typeof PHONE_SLOTS;
  align?: 'right';
  /** A width utility such as md:w-32. Leave it off the main column, which takes what is left. */
  width?: string;
  /** Drops the column on desktop when the table itself has less room than this. */
  needs?: 'medium' | 'wide';
  /** Only in the stacked rows, for facts the desktop table splits into columns. */
  phoneOnly?: boolean;
  /** Makes the column sortable. Rows without a value go last. */
  sort?: (row: T) => string | number | undefined;
  /** The cell has its own links or buttons, so it stays above the link that covers the row. */
  interactive?: boolean;
  /** For columns of buttons, where a visible header would say nothing. */
  hideHeader?: boolean;
};

type Props<T> = {
  /** What the table lists, for screen readers. */
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Makes the whole row open a page. The link itself is the title cell. */
  rowLink?: (row: T) => string;
};

type Sort = { key: string; descending: boolean };

function sortRows<T>(rows: T[], columns: Column<T>[], sort: Sort | null) {
  const value = columns.find(({ key }) => key === sort?.key)?.sort;
  if (!sort || !value) return rows;
  return rows.toSorted((rowA, rowB) => {
    const a = value(rowA);
    const b = value(rowB);
    if (a === undefined || b === undefined) {
      return Number(a === undefined) - Number(b === undefined);
    }
    const order =
      typeof a === 'number' && typeof b === 'number'
        ? a - b
        : String(a).localeCompare(String(b), 'en', { numeric: true });
    return sort.descending ? -order : order;
  });
}

const visibility = ({ needs, phoneOnly }: Pick<Column<never>, 'needs' | 'phoneOnly'>) =>
  cn(
    needs === 'medium' && 'md:@max-2xl:hidden',
    needs === 'wide' && 'md:@max-4xl:hidden',
    phoneOnly && 'md:hidden',
  );

const isTitle = ({ phone }: Pick<Column<never>, 'phone'>) =>
  phone === 'title' || phone === 'tallTitle';

/** Rows and columns on desktop, stacked rows on phones. Sorts and pages what it is given. */
export function DataTable<T>({ label, columns, rows, rowKey, rowLink }: Props<T>) {
  const [sort, setSort] = useState<Sort | null>(null);
  const [chosenPage, setPage] = useState(0);
  const lastPage = Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1);
  // Searching can leave fewer pages than the one being shown.
  const page = Math.min(chosenPage, lastPage);
  const start = page * PAGE_SIZE;
  const shown = sortRows(rows, columns, sort).slice(start, start + PAGE_SIZE);

  /** Ascending, then descending, then back to the order the page chose. */
  function toggleSort(key: string) {
    setPage(0);
    setSort((current) =>
      current?.key !== key
        ? { key, descending: false }
        : current.descending
          ? null
          : { key, descending: true },
    );
  }

  // The roles are explicit because browsers drop them when CSS changes how a table is displayed.
  return (
    <div className="surface @container">
      <table role="table" aria-label={label} className="w-full max-md:block md:table-fixed">
        <thead role="rowgroup" className="border-b bg-background max-md:hidden">
          <tr role="row">
            {columns.map((column) => {
              const direction = sort?.key === column.key && sort;
              const SortIcon = !direction
                ? ChevronsUpDown
                : direction.descending
                  ? ArrowDown
                  : ArrowUp;
              return (
                <th
                  key={column.key}
                  role="columnheader"
                  scope="col"
                  aria-sort={
                    direction ? (direction.descending ? 'descending' : 'ascending') : undefined
                  }
                  className={cn(
                    'type-caption h-9 px-2 text-left font-medium text-muted-foreground first:pl-5 last:pr-5',
                    column.align === 'right' && 'text-right',
                    column.width,
                    visibility(column),
                  )}
                >
                  {column.sort ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      className={cn(
                        'focus-ring group/sort inline-flex items-baseline gap-1 rounded-sm transition-colors duration-120 hover:text-foreground',
                        column.align === 'right' && 'flex-row-reverse',
                        direction && 'text-foreground',
                      )}
                    >
                      {column.header}
                      <SortIcon
                        className={cn(
                          'size-3 translate-y-0.5',
                          !direction &&
                            'opacity-0 transition-opacity group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100',
                        )}
                        aria-hidden
                      />
                    </button>
                  ) : column.hideHeader ? (
                    <span className="sr-only">{column.header}</span>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody role="rowgroup" className="divide-y max-md:block">
          {shown.map((row) => (
            <tr
              key={rowKey(row)}
              role="row"
              className={cn(
                'relative max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto_auto] max-md:gap-y-0.5 max-md:px-4 max-md:py-3',
                rowLink && 'transition-colors duration-120 hover:bg-background',
              )}
            >
              {columns.map((column) => {
                const content = column.cell(row);
                return (
                  <td
                    key={column.key}
                    role="cell"
                    className={cn(
                      'min-w-0 break-words max-md:empty:hidden md:h-13 md:px-2 md:py-2 md:first:pl-5 md:last:pr-5',
                      column.align === 'right' && 'md:text-right',
                      column.interactive && 'relative z-10',
                      PHONE_SLOTS[column.phone],
                      visibility(column),
                    )}
                  >
                    {isTitle(column) && rowLink ? (
                      <Link
                        to={rowLink(row)}
                        className="font-medium outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
                      >
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {lastPage > 0 && (
        <nav
          aria-label={`Pages of ${label.toLowerCase()}`}
          className="flex items-center justify-between gap-4 border-t py-1.5 pr-2 pl-4 md:pr-3 md:pl-5"
        >
          <p className="type-meta text-muted-foreground" aria-live="polite">
            {start + 1} to {Math.min(start + PAGE_SIZE, rows.length)} of {rows.length}
          </p>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous page"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next page"
              disabled={page === lastPage}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}

/** A second, quieter line under a cell's main text. */
export const CellNote = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn('type-meta block font-normal text-muted-foreground', className)}>
    {children}
  </span>
);
