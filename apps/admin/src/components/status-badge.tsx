import { cn } from 'cn';

/**
 * Only statuses that need someone's attention get a filled chip. Everything else is a dot and plain
 * text, so problems stand out in a long table.
 */
const TONES = {
  neutral: { dot: 'border border-sage bg-transparent' },
  good: { dot: 'bg-success' },
  info: { dot: 'bg-info' },
  warning: { chip: 'bg-warning-soft text-warning', dot: 'bg-warning' },
  bad: { chip: 'bg-destructive-soft text-destructive', dot: 'bg-destructive' },
} satisfies Record<string, { chip?: string; dot: string }>;
export type Tone = keyof typeof TONES;

export function StatusBadge({ tone, children }: { tone: Tone; children: string }) {
  const { dot, chip }: { dot: string; chip?: string } = TONES[tone];
  return (
    <span
      className={cn(
        'type-caption inline-flex h-5.5 items-center gap-1.5 justify-self-start font-medium whitespace-nowrap',
        chip && ['rounded-sm px-1.5', chip],
      )}
    >
      <span className={cn('size-1.5 shrink-0 rounded-full', dot)} aria-hidden />
      {children}
    </span>
  );
}
