// The front of the menu: the telephone number as wide as the sheet, a keypad under it, and one dish
// standing on the paper. Type a number and the dish changes.
import { useState, type CSSProperties } from 'react';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { groups, rowEm, twoRows, width } from '../lib/digits';
import { phone } from '../lib/format';
import { useHant } from '../lib/hant';
import { itemImage } from '../lib/images';
import { byName, count, type Numbered } from '../lib/numbers';
import { menu } from '../lib/store';
import { AddButtons } from './Dish';
import { dishAt, Keypad } from './Keypad';
import { StatusLine } from './Status';
import { DishPic, Hant, MenuLink, useUi } from './ui';

const RESERVED = '+10000000000'; // holds the room until the restaurant's number is known

function BigNumber({ e164 }: { e164: string | null }) {
  const g = groups(e164 ?? RESERVED);
  const [one, two] = twoRows(g);
  const style = { ['--em' as string]: rowEm(one) } as CSSProperties;
  const inner = [one, two].map((row, r) => (
    <span key={r} aria-hidden="true" className={`num-row num-row-${r + 1}`}>
      {row.map((x, i) => <span key={i} className="num-group" style={{ ['--own' as string]: width(x) } as CSSProperties}>{x}</span>)}
    </span>
  ));
  if (!e164) return <p className="num is-waiting" style={style} aria-hidden="true">{inner}</p>;
  return <a className="num" style={style} href={`tel:${e164}`}><span className="sr-only">Call {phone(e164)}</span>{inner}</a>;
}

export function Front() {
  const c = useContent();
  const { menu: m, ordering } = useReadable(menu);
  const [typed, setTyped] = useState('');
  const { openKeypad } = useUi();
  const all = m ? count(m) : null;
  const usual = all ? byName(all, c.text('front.dish')) ?? all.all.find((d) => itemImage(d.item)) ?? all.all[0] ?? null : null;
  const dish = dishAt(m, typed) ?? usual;
  const a = ordering?.business.address;
  return (
    <section className="front" aria-labelledby="front-h">
      <h1 id="front-h" className="sr-only">{c.text('brand.name')}. {c.text('brand.line')}</h1>
      <BigNumber e164={ordering?.business.phone ?? null} />
      <div className="front-left">
        <p className="front-line">{c.text('brand.line')}</p>
        {a && <address>{a.line1}{a.line2 && `, ${a.line2}`}</address>}
        {ordering && !(ordering.accepting && ordering.openNow) && <StatusLine status={ordering} />}
        <MenuLink className="btn front-go">See the whole menu{all && <> <span className="fig">1–{all.all.length}</span></>}</MenuLink>
        <button type="button" className="btn btn-line front-know" onClick={openKeypad} aria-haspopup="dialog">Know your number?</button>
      </div>
      <div className="front-pad">{m ? <Keypad menu={m} value={typed} onChange={setTyped} onEntered={() => setTyped('')} /> : <div className="keypad is-waiting" />}</div>
      <div className="front-dish">
        {m && dish && <Stage key={dish.item.id} dish={dish} first={dish === usual} />}
        {m && dish && (
          <div className="front-cap">
            <DishCaption dish={dish} />
            <AddButtons dish={dish} menu={m} />
          </div>
        )}
      </div>
    </section>
  );
}

/** The dish itself: its picture, or its Chinese name, or its number, as large as the paper allows. */
export function Stage({ dish, first = false, sizes = '(max-width: 699px) 92vw, (max-width: 1099px) 50vw, 40vw' }: { dish: Numbered; first?: boolean; sizes?: string }) {
  const hant = useHant().dish(dish.item.name);
  return (
    <div className={`stage${first ? ' is-first' : ''}`} aria-hidden="true">
      {itemImage(dish.item)
        ? <DishPic item={dish.item} sizes={sizes} eager high={first} />
        : hant ? <span className="stage-hant" lang="zh-Hant" style={{ ['--n' as string]: Math.ceil(hant.length / (hant.length > 3 ? 2 : 1)), ['--c' as string]: hant.length > 3 ? 2 : 1 } as CSSProperties}>{hant}</span> : <span className="stage-n" style={{ ['--own' as string]: width(String(dish.n)) } as CSSProperties}>{dish.n}</span>}
    </div>
  );
}

export function DishCaption({ dish }: { dish: Numbered }) {
  const hant = useHant().dish(dish.item.name);
  const { openDish } = useUi();
  return (
    <button type="button" className="cap" onClick={() => openDish(dish)} aria-haspopup="dialog">
      <span className="cap-n">{dish.n}</span>
      <span className="cap-what"><span className="cap-name">{dish.item.name}</span>{hant && <> <Hant>{hant}</Hant></>}</span>
    </button>
  );
}
