import type { RentCollectionRow } from '@pms/shared';
import { cn } from 'cn';
import { useState } from 'react';
import { formatMoney, formatMonth } from '@/lib/format';

export type CollectionMonth = Omit<RentCollectionRow, 'propertyId'>;

/** From the bottom of each column up. */
const PARTS = [
  { key: 'paidCents', label: 'Paid', color: 'bg-sage' },
  { key: 'dueCents', label: 'Not late yet', color: 'bg-input' },
  { key: 'lateCents', label: 'Late', color: 'bg-destructive' },
] as const;

const totalOf = ({ paidCents, dueCents, lateCents }: CollectionMonth) =>
  paidCents + dueCents + lateCents;

const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const compactMoney = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** Round amounts from zero to just above the tallest column. */
function axisTicks(maxCents: number): number[] {
  const rough = maxCents / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5].find((size) => size * power >= rough) ?? 10) * power;
  return Array.from({ length: Math.ceil(maxCents / step) + 1 }, (_, index) => index * step);
}

const describeMonth = (month: CollectionMonth) =>
  `${formatMonth(month.month)}: ${formatMoney(month.paidCents)} of ${formatMoney(totalOf(month))} paid` +
  (month.lateCents > 0 ? `, ${formatMoney(month.lateCents)} late` : '');

function Summary({ months }: { months: CollectionMonth[] }) {
  const sum = (amount: (month: CollectionMonth) => number) =>
    months.reduce((total, month) => total + amount(month), 0);
  const paid = sum(({ paidCents }) => paidCents);
  const total = sum(totalOf);
  return (
    <div>
      {/* Rounded down, so it only says 100% when everything is paid. */}
      <p className="type-figure">{Math.floor((paid / total) * 100)}% paid</p>
      <p className="type-meta text-muted-foreground">
        {formatMoney(paid)} of {formatMoney(total)} due
      </p>
    </div>
  );
}

const Legend = () => (
  <ul className="type-meta flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
    {PARTS.map(({ key, label, color }) => (
      <li key={key} className="flex items-center gap-1.5">
        <span aria-hidden className={cn('size-2.5 rounded-[2px]', color)} />
        {label}
      </li>
    ))}
  </ul>
);

/** Sits beside its column, on whichever side has more room. */
function Readout({
  month,
  index,
  count,
}: {
  month: CollectionMonth;
  index: number;
  count: number;
}) {
  const left =
    index < count / 2
      ? `min(${((index + 1) / count) * 100}%, 100% - 12rem)`
      : `max(0px, ${(index / count) * 100}% - 12rem)`;
  return (
    <div
      aria-hidden
      className="type-meta pointer-events-none absolute top-0 z-10 grid w-48 gap-1 rounded-md border bg-card px-3 py-2.5 shadow-popover"
      style={{ left }}
    >
      <p className="font-medium">{formatMonth(month.month)}</p>
      {PARTS.map(({ key, label, color }) => (
        <p key={key} className="flex items-center gap-2">
          <span className={cn('h-0.5 w-3 rounded-full', color)} />
          <span className="text-muted-foreground">{label}</span>
          <span className="ml-auto font-medium">{formatMoney(month[key])}</span>
        </p>
      ))}
      <p className="flex justify-between border-t pt-1">
        <span className="text-muted-foreground">Total due</span>
        <span className="font-medium">{formatMoney(totalOf(month))}</span>
      </p>
    </div>
  );
}

/** One column per month of rent due, split into what is paid and what isn't. Some must be due. */
export function CollectionChart({ months }: { months: CollectionMonth[] }) {
  const [active, setActive] = useState<string | null>(null);
  const ticks = axisTicks(Math.max(...months.map(totalOf)));
  const top = ticks.at(-1) ?? 1;
  const formatTick = (cents: number) =>
    top >= 1_000_000 ? compactMoney.format(cents / 100) : formatMoney(cents);
  const activeIndex = months.findIndex(({ month }) => month === active);
  const activeMonth = months[activeIndex];

  return (
    <div className="surface grid gap-5 p-4 md:p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <Summary months={months} />
        <Legend />
      </div>
      <div className="flex gap-2.5">
        <div aria-hidden className="type-caption relative h-52 text-right text-muted-foreground">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {formatTick(tick)}
            </span>
          ))}
          {/* Holds the width of the widest label. */}
          {ticks.map((tick) => (
            <span key={tick} className="invisible block h-0">
              {formatTick(tick)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div aria-hidden className="absolute inset-x-0 top-0 h-52">
            {ticks.map((tick) => (
              <span
                key={tick}
                className={cn('absolute inset-x-0 border-t', tick === 0 && 'border-input')}
                style={{ bottom: `${(tick / top) * 100}%` }}
              />
            ))}
          </div>
          <ul className="relative flex" aria-label="Rent paid by month due">
            {months.map((month, index) => (
              <li key={month.month} className="min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={describeMonth(month)}
                  onPointerEnter={() => setActive(month.month)}
                  onPointerLeave={(event) => {
                    if (event.pointerType === 'mouse') setActive(null);
                  }}
                  onFocus={() => setActive(month.month)}
                  onBlur={() => setActive(null)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') setActive(null);
                  }}
                  className="focus-ring block w-full rounded-sm focus-visible:-outline-offset-2"
                >
                  <span
                    className={cn(
                      'flex h-52 items-end justify-center px-[15%] transition-colors duration-120',
                      month.month === active && 'bg-foreground/5',
                    )}
                  >
                    <span
                      className="flex w-full max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-sm"
                      style={{ height: `${(totalOf(month) / top) * 100}%` }}
                    >
                      {PARTS.filter(({ key }) => month[key] > 0).map(({ key, color }) => (
                        <span
                          key={key}
                          className={cn('min-h-0.5 basis-0', color)}
                          style={{ flexGrow: month[key] }}
                        />
                      ))}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'type-caption block pt-2 text-muted-foreground',
                      // Twelve names don't fit on a phone, so every other one shows.
                      months.length > 6 &&
                        (months.length - 1 - index) % 2 === 1 &&
                        'max-md:invisible',
                    )}
                  >
                    {shortMonth.format(new Date(`${month.month}T00:00:00Z`))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {activeMonth && <Readout month={activeMonth} index={activeIndex} count={months.length} />}
        </div>
      </div>
    </div>
  );
}
