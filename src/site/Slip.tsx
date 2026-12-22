// One dish as an order slip. On one side the dish, on a solid panel of ink; on the other the slip the
// kitchen gets: the number, ruled choices, a note, the sum. The engine's selection controller checks
// every rule; this only prints them.
import { useEffect, useRef, useState } from 'react';
import type { Menu } from '@profitstudio/restaurant-engine';
import { useItemSelection } from '@profitstudio/restaurant-engine/react';
import { money, price } from '../lib/format';
import { useHant } from '../lib/hant';
import { itemImage } from '../lib/images';
import { canOrder, type Numbered } from '../lib/numbers';
import { cart } from '../lib/store';
import { Stage } from './Front';
import { soldWhen } from './Status';
import { calm, CloseButton, Hant, isCutout, Stepper } from './ui';

export function Slip({ dish, menu: m, onClose }: { dish: Numbered; menu: Menu; onClose(added: string | null): void }) {
  const { item, n } = dish;
  const ref = useRef<HTMLDialogElement>(null);
  const sel = useItemSelection(item);
  const hant = useHant().dish(item.name);
  const [tries, setTries] = useState(0);
  const added = useRef(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  // The first size stands ready, so the price is there from the start; the engine still decides what is valid.
  const { selection, variantId } = sel;
  useEffect(() => { const first = item.variants.find((v) => v.available); if (!variantId && first) selection.chooseVariant(first.id); }, [item, selection, variantId]);
  // After a refused "Add", the first problem comes into view and takes focus.
  useEffect(() => {
    if (!tries) return;
    const el = ref.current?.querySelector<HTMLElement>('.problem');
    el?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  }, [tries]);
  const add = () => {
    const line = sel.selection.confirm();
    if (!line) { setTries((x) => x + 1); return; }
    cart.add(line);
    added.current = true;
    ref.current?.close();
  };
  // The engine refuses a sized dish without a size; say so beside the sizes.
  const sizeMissing = tries > 0 && item.variants.length > 0 && !sel.variantId && !!sel.problem;
  const total = sel.unitEstimate !== null ? sel.unitEstimate * sel.quantity : null;
  const when = soldWhen(dish.category);
  const off = !canOrder(item);
  const photo = itemImage(item) && !isCutout(item);
  return (
    <dialog ref={ref} className="window slip-window" aria-labelledby="item-h"
      onClose={() => onClose(added.current ? item.name : null)}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <form method="dialog" className="window-in slip" onSubmit={(e) => { e.preventDefault(); add(); }} noValidate>
        <CloseButton onClick={() => ref.current?.close()} />
        <div className={`slip-scroll${itemImage(item) ? '' : ' no-pic'}`}>
          <div className={`slip-pic${photo ? ' is-photo' : ''}`}><Stage dish={dish} sizes="(max-width: 799px) 88vw, 46vw" /></div>
          <div className="slip-paper">
            <header>
              <p className="slip-n" aria-hidden="true">{n}</p>
              <div>
                <h2 id="item-h"><span className="sr-only">{n}. </span>{item.name}</h2>
                <Hant>{hant}</Hant>
              </div>
            </header>
            <div className="slip-facts">
              {item.description && <p className="slip-desc">{item.description}</p>}
              {when && <p><strong>{when}.</strong> Choose a pickup or delivery time in those hours.</p>}
              <p>
                {item.dietaryTags.length > 0 && <span>{item.dietaryTags.map((t) => t.label).join(', ')}. </span>}
                {item.allergenInfo === 'provided'
                  ? (item.allergens.length > 0
                    ? <span><strong>Allergens:</strong> {item.allergens.map((a) => `${a.label}${a.level === 'may_contain' ? ' (may contain)' : ''}`).join(', ')}.</span>
                    : <span>No listed allergens.</span>)
                  : <span>Allergen information not provided. Ask us before you order.</span>}
              </p>
            </div>

            {item.variants.length > 0 && (
              <fieldset aria-invalid={sizeMissing ? true : undefined} aria-describedby={sizeMissing ? 'size-problem' : undefined}>
                <legend><span className="opt-name">Size</span> <span className="opt-rule">Choose 1</span></legend>
                <div className="ticks">
                  {item.variants.map((v) => (
                    <label key={v.id} className="tick">
                      <input type="radio" name="variant" checked={sel.variantId === v.id} disabled={!v.available} onChange={() => sel.selection.chooseVariant(v.id)} />
                      <span>{v.name}</span> <span className="fig">{v.available ? price(v.price, m.currency) : 'sold out'}</span>
                    </label>
                  ))}
                </div>
                {sizeMissing && <p id="size-problem" className="problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
              </fieldset>
            )}

            {sel.groups.map((g) => (
              <fieldset key={g.group.id} aria-describedby={g.problem ? g.ids.problem : undefined} aria-invalid={g.problem ? true : undefined}>
                <legend id={g.ids.legend}><span className="opt-name">{g.group.name}</span> <span id={g.ids.rule} className="opt-rule">{g.rule}</span></legend>
                <div className="ticks">
                  {g.group.options.map((o) => (
                    <label key={o.id} className="tick">
                      <input type={g.control} name={`g-${g.group.id}`} checked={g.selected.includes(o.id)} disabled={!o.available} onChange={() => sel.selection.toggleOption(g.group.id, o.id)} />
                      <span>{o.name}</span>{!o.available ? <> <span className="fig">sold out</span></> : o.priceDelta ? <> <span className="fig">+{price(o.priceDelta, m.currency)}</span></> : null}
                    </label>
                  ))}
                </div>
                {g.problem && <p id={g.ids.problem} className="problem" tabIndex={-1}>{g.problem}</p>}
              </fieldset>
            ))}

            {item.allowInstructions && (
              <div className="field">
                <label htmlFor="item-note">Note for the kitchen <span className="opt-rule">optional</span></label>
                <textarea id="item-note" maxLength={200} rows={2} value={sel.instructions} onChange={(e) => sel.selection.setInstructions(e.target.value)} />
              </div>
            )}
            {tries > 0 && sel.problem && !sizeMissing && !sel.groups.some((g) => g.problem) && <p className="problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
          </div>
        </div>
        <div className="window-foot">
          {off ? <p className="add-off">Sold out today</p> : (
            <>
              <Stepper value={sel.quantity} label="Quantity" max={item.maxQuantity} onLess={() => sel.selection.setQuantity(sel.quantity - 1)} onMore={() => sel.selection.setQuantity(sel.quantity + 1)} />
              <button type="submit" className="btn btn-wide"><span>Add to order</span>{total !== null && <span className="fig">{money(total, m.currency)}</span>}</button>
            </>
          )}
        </div>
      </form>
    </dialog>
  );
}
