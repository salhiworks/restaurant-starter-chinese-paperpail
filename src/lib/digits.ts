// The telephone number is set as wide as the sheet. Dela Gothic One's own advance widths (in em) are kept
// here, so the size is known before the font arrives and nothing moves when it does.
const EM: Record<string, number> = { 0: 0.917, 1: 0.588, 2: 0.835, 3: 0.881, 4: 0.924, 5: 0.884, 6: 0.856, 7: 0.777, 8: 0.876, 9: 0.856 };
const TIGHT = -0.02; // the letter-spacing it is set with (styles.css)
const GAP = 0.2; // between two groups on one row
export const width = (digits: string) => [...digits].reduce((n, d) => n + (EM[d] ?? 0.86) + TIGHT, 0);

/** A stored number in the groups people say it in: +17185550147 → 718, 555, 0147. */
export function groups(e164: string): string[] {
  const us = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164);
  if (us) return us.slice(1);
  const d = e164.replace(/\D/g, '');
  const out: string[] = [];
  for (let i = 0; i < d.length;) { const left = d.length - i; const take = left > 4 ? 3 : left; out.push(d.slice(i, i + take)); i += take; }
  return out;
}
/** Two rows for a wide sheet: the first is as wide as the sheet, the second leaves room beside it. */
export function twoRows(g: string[]): [string[], string[]] {
  const cut = Math.max(1, Math.ceil((g.length * 2) / 3 - 0.01));
  return [g.slice(0, cut), g.slice(cut)];
}
export const rowEm = (row: string[]) => row.reduce((n, g) => n + width(g), 0) + GAP * Math.max(0, row.length - 1);
