/** True when every word of the search appears somewhere in the text. */
export function matchesSearch(search: string, parts: (string | null | undefined | false)[]) {
  const text = parts.filter(Boolean).join(' ').toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}
