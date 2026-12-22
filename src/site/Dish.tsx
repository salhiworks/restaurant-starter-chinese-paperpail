// How a dish is printed: as a numbered line of the menu, as a row of a ruled table, and as the
// buttons that put it in the order. All three open the same slip.
import type { Menu } from '@profitstudio/restaurant-engine';
import { site } from '../content/site';
import { price } from '../lib/format';
import { useHant } from '../lib/hant';
import { canOrder, type Numbered } from '../lib/numbers';
import { Chile, Hant, useUi } from './ui';

/** The name with its chile mark, which never stands on a line of its own. */
function Name({ dish }: { dish: Numbered }) {
  const { name } = dish.item;
  if (!hot(dish)) return <>{name}</>;
  const cut = name.lastIndexOf(' ') + 1;
  return <>{name.slice(0, cut)}<span className="fig">{name.slice(cut)}&nbsp;<Chile /></span></>;
}
/** A price as a printed menu sets it: always two decimals, the currency said but not repeated on every line. */
function Amount({ minor, currency }: { minor: number; currency: string }) {
  const f = new Intl.NumberFormat(site.locale, { style: 'currency', currency });
  const parts = f.formatToParts(minor / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2));
  return <>{parts.map((p, i) => (p.type === 'currency' ? <span key={i} className="sr-only">{p.value}</span> : p.value))}</>;
}
const hot = (d: Numbered) => d.item.dietaryTags.some((t) => t.code === 'spicy');
/** Pint and quart: a group whose dishes mostly come in the same two sizes prints them once, over the prices. */
export function sharedSizes(dishes: Numbered[]): string[] | null {
  const sized = dishes.filter((d) => d.item.variants.length);
  if (sized.length < 2 || sized.length * 2 <= dishes.length) return null;
  const key = (d: Numbered) => d.item.variants.map((v) => v.name).join('|');
  const first = key(sized[0]!);
  return sized.every((d) => key(d) === first) && sized[0]!.item.variants.length <= 2 ? sized[0]!.item.variants.map((v) => v.name) : null;
}

export function DishLine({ dish, menu, sizes }: { dish: Numbered; menu: Menu; sizes: string[] | null }) {
  const { openDish } = useUi();
  const hant = useHant().dish(dish.item.name);
  const { item, n } = dish;
  const off = !canOrder(item);
  return (
    <li>
      <button type="button" className={`line${off ? ' is-off' : ''}`} data-dish={n} onClick={() => openDish(dish)} aria-haspopup="dialog">
        <span className="line-n">{n}</span>
        <span className="line-what">
          <span className="line-name"><Name dish={dish} /></span>
          <span className="line-lead" aria-hidden="true" />
          <span className="line-price">
            {off ? 'sold out'
              : item.variants.length
                ? item.variants.map((v) => <span key={v.id} className={v.available ? undefined : 'gone'}><span className={sizes ? 'sr-only' : 'line-size'}>{v.name} </span>{v.available ? <Amount minor={v.price} currency={menu.currency} /> : <><s aria-hidden="true"><Amount minor={v.price} currency={menu.currency} /></s><span className="sr-only">sold out</span></>}</span>)
                : <span>{item.price !== null && <Amount minor={item.price} currency={menu.currency} />}</span>}
          </span>
        </span>
        {(hant || item.description) && <span className="line-more"><Hant>{hant}</Hant>{hant && item.description ? ' ' : ''}{item.description}</span>}
      </button>
    </li>
  );
}

/** Combination plates and lunch: a ruled table, one button per row. */
export function DishTable({ dishes, menu, label }: { dishes: Numbered[]; menu: Menu; label: string }) {
  const { openDish } = useUi();
  return (
    <ul className="ruled" aria-label={label}>
      {dishes.map((d) => {
        const off = !canOrder(d.item);
        const from = d.item.variants.length ? Math.min(...d.item.variants.map((v) => v.price)) : d.item.price;
        return (
          <li key={d.item.id}>
            <button type="button" className={`ruled-row${off ? ' is-off' : ''}`} data-dish={d.n} onClick={() => openDish(d)} aria-haspopup="dialog">
              <span className="ruled-n">{d.n}</span>
              <span className="ruled-name"><Name dish={d} /></span>
              <span className="ruled-price">{off ? 'sold out' : from !== null && <Amount minor={from} currency={menu.currency} />}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** One button per size, or one for the dish: straight into the order. */
export function AddButtons({ dish, menu, onAdded, solid = true }: { dish: Numbered; menu: Menu; onAdded?(): void; solid?: boolean }) {
  const { add } = useUi();
  const { item } = dish;
  const cls = solid ? 'btn' : 'btn btn-line';
  if (!canOrder(item)) return <p className="add-off">Sold out today</p>;
  const go = (id?: string) => { if (add(dish, id)) onAdded?.(); };
  if (!item.variants.length) return <button type="button" className={cls} onClick={() => go()}><span>Add</span><span className="sr-only"> {item.name}</span> <span className="fig">{price(item.price ?? 0, menu.currency)}</span></button>;
  return (
    <span className="add-sizes">
      {item.variants.map((v) => (
        <button key={v.id} type="button" className={cls} disabled={!v.available} onClick={() => go(v.id)}>
          <span className="sr-only">Add {item.name}, </span><span>{v.name}</span> <span className="fig">{v.available ? price(v.price, menu.currency) : 'sold out'}</span>
        </button>
      ))}
    </span>
  );
}
