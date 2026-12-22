// "Know your number?" A real keypad over a real field. Type on the keys, or on a keyboard, and the dish
// with that number answers; Enter puts it in the order. The numbers are counted from the menu itself.
import { useId, useRef, type FormEvent } from 'react';
import type { Menu } from '@profitstudio/restaurant-engine';
import { canOrder, count, type Numbered } from '../lib/numbers';
import { useUi } from './ui';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
export const dishAt = (menu: Menu | null | undefined, typed: string) => (menu && typed ? count(menu).all[Number(typed) - 1] ?? null : null);

export function Keypad({ menu, value, onChange, onEntered, inWindow = false, children }: {
  menu: Menu; value: string; onChange(v: string): void;
  /** After Enter put the dish in the order. */ onEntered?(): void;
  /** In its own window: the field takes focus, and a phone does not put its keyboard over the keys. */ inWindow?: boolean;
  children?: (dish: Numbered | null) => React.ReactNode;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { add, openDish } = useUi();
  const { all } = count(menu);
  const most = String(all.length).length;
  const dish = dishAt(menu, value);
  // On the keys, a digit that would run past the last number starts a new one; typed in the field, it is said to be missing.
  const put = (raw: string) => onChange(raw.replace(/\D/g, '').replace(/^0+/, '').slice(0, most));
  const press = (k: string) => put(Number(value + k) > all.length ? k : value + k);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!dish) return;
    if (!canOrder(dish.item) || dish.item.variants.length > 1) { openDish(dish); return; }
    if (add(dish)) onEntered?.();
  };
  const say = !value ? '' : dish ? `${dish.n}, ${dish.item.name}${canOrder(dish.item) ? '' : ', sold out today'}` : `No number ${value}. The menu goes up to ${all.length}.`;
  return (
    <form className="keypad" onSubmit={submit} aria-labelledby={`${id}h`}>
      <h2 id={`${id}h`} className="keypad-q"><label htmlFor={`${id}i`}>Know your number?</label></h2>
      <div className="keypad-read">
        <input ref={input} id={`${id}i`} inputMode={inWindow ? 'none' : 'numeric'} data-focus={inWindow || undefined} pattern="[0-9]*" autoComplete="off" enterKeyHint="go" value={value} placeholder={`1–${all.length}`} aria-describedby={`${id}s`}
          onChange={(e) => put(e.target.value)} />
        <p id={`${id}s`} className={`keypad-say${value && !dish ? ' is-none' : ''}`} role="status" aria-live="polite">{say}</p>
      </div>
      <div className="keypad-keys" role="group" aria-label="Keypad">
        {KEYS.map((k) => <button key={k} type="button" onClick={() => press(k)}>{k}</button>)}
        <button type="button" className="is-word" onClick={() => { put(''); input.current?.focus({ preventScroll: true }); }} disabled={!value}>Clear</button>
        <button type="button" onClick={() => press('0')}>0</button>
        <button type="button" className="is-word" aria-label="Delete the last digit" onClick={() => put(value.slice(0, -1))} disabled={!value}>
          <svg viewBox="0 0 24 20" aria-hidden="true"><path d="M8 2h14v16H8L1.500 10zM11 7l6 6M17 7l-6 6" /></svg>
        </button>
      </div>
      {children?.(dish)}
    </form>
  );
}
