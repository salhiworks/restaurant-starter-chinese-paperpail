// The numbers on the menu. They are counted from the engine's own menu order, first dish to last, and
// never typed in anywhere: add, move or hide a dish in the dashboard and everything after it counts again.
import type { Menu, MenuCategory, MenuItem } from '@profitstudio/restaurant-engine';

export type Numbered = { n: number; item: MenuItem; category: MenuCategory };
export type Count = { all: Numbered[]; byId: Map<string, Numbered>; ranges: Map<string, [number, number]> };

const counted = new WeakMap<Menu, Count>();
export function count(menu: Menu): Count {
  const known = counted.get(menu);
  if (known) return known;
  const all: Numbered[] = [];
  const ranges = new Map<string, [number, number]>();
  for (const category of menu.categories) {
    if (!category.items.length) continue;
    const from = all.length + 1;
    for (const item of category.items) all.push({ n: all.length + 1, item, category });
    ranges.set(category.id, [from, all.length]);
  }
  const out = { all, byId: new Map(all.map((x) => [x.item.id, x])), ranges };
  counted.set(menu, out);
  return out;
}

/** Names meet across typographic and plain apostrophes, capitals and stray spaces. */
const plain = (s: string) => s.trim().toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ');
export const sameName = (a: string, b: string) => plain(a) === plain(b);
export const byName = (c: Count, name: string) => c.all.find((x) => sameName(x.item.name, name)) ?? null;

/** Whether anything of this dish can be ordered (its sizes may sell out one by one). */
export const canOrder = (i: MenuItem) => i.available && (i.variants.length ? i.variants.some((v) => v.available) : i.price !== null);
/** An address on the page for a group of the menu. */
export const groupId = (c: MenuCategory) => `g-${c.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || c.id}`;
