const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map((word) => word?.[0]?.toUpperCase() ?? '')
    .join('');
};

/** Decorative: the person's name is always written beside it or on the button around it. */
export const Avatar = ({ name }: { name: string }) => (
  <span
    aria-hidden
    className="type-caption grid size-8 shrink-0 place-items-center rounded-md bg-primary font-medium text-primary-foreground"
  >
    {initials(name)}
  </span>
);
