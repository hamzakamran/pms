/** Longer amounts can't be stored exactly in cents. */
const MAX_DOLLAR_DIGITS = 12;

/** Adds the dollar sign and commas to an amount as it is typed, such as $1,234.5. */
export function formatTypedMoney(text: string) {
  const [whole = '', ...rest] = text.replace(/[^\d.]/g, '').split('.');
  const dollars = whole
    .replace(/^0+(?=\d)/, '')
    .slice(0, MAX_DOLLAR_DIGITS)
    .replace(/\B(?=(\d{3})+$)/g, ',');
  const cents = rest.length > 0 ? `.${rest.join('').slice(0, 2)}` : '';
  return dollars || cents ? `$${dollars}${cents}` : '';
}

/** Where the caret goes in `formatted` so it follows the same digits as it did in `typed`. */
export function caretAfter(typed: string, caret: number | null, formatted: string) {
  let remaining = typed.slice(0, caret ?? undefined).replace(/[^\d.]/g, '').length;
  let index = formatted.startsWith('$') ? 1 : 0;
  while (remaining > 0 && index < formatted.length) {
    if (formatted[index] !== ',') remaining -= 1;
    index += 1;
  }
  return index;
}

/** Takes the amount without its dollar sign and commas. */
export const parseCents = (text: string) =>
  /^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(text) ? Math.round(Number(text) * 100) : NaN;
