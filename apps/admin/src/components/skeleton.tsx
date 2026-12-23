import { cn } from 'cn';

/** Holds the place of something still loading. Appears late, so fast loads don't flicker. */
export const Skeleton = ({ className }: { className?: string }) => (
  <span
    aria-hidden
    className={cn(
      'block h-3 animate-in rounded-sm bg-border fade-in-0 fill-mode-backwards delay-150 duration-300',
      className,
    )}
  />
);
