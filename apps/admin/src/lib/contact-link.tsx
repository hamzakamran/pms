/** An email address or phone number that opens the matching app. */
export const contactLink = (scheme: 'mailto' | 'tel', value: string | undefined) =>
  value && (
    <a href={`${scheme}:${value}`} className="underline underline-offset-4">
      {value}
    </a>
  );
