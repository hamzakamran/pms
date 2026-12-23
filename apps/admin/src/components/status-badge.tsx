import { cn } from 'cn';

const TONES = {
  neutral: 'bg-muted text-foreground',
  good: 'bg-primary-soft text-primary',
  warning: 'bg-warning-soft text-warning',
  bad: 'bg-destructive-soft text-destructive',
};
export type Tone = keyof typeof TONES;

export function StatusBadge({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-self-start rounded-sm px-2 py-0.5 text-sm font-medium whitespace-nowrap',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}
