// The whole menu, unfolded: index tabs along the top edge, then numbered columns between the folds.
// The columns are filled from left to right in the menu's own order, and no group is cut by a fold.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Menu, MenuCategory } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { groups, width } from '../lib/digits';
import { phone } from '../lib/format';
import { useHant } from '../lib/hant';
import { itemImage } from '../lib/images';
import { count, groupId, type Numbered } from '../lib/numbers';
import { menu } from '../lib/store';
import { DishLine, sharedSizes } from './Dish';
import { Tables } from './Home';
import { soldWhen } from './Status';
import { Areas } from './Visit';
import { calm, Chile, DishPic, goTo, Hant, MenuLink, Pic, useUi } from './ui';

const QUERIES = ['(min-width: 1100px)', '(min-width: 700px)'];
const watch = (on: () => void) => { const qs = QUERIES.map((q) => matchMedia(q)); qs.forEach((q) => q.addEventListener('change', on)); return () => qs.forEach((q) => q.removeEventListener('change', on)); };
const useColumns = () => useSyncExternalStore(watch, () => (matchMedia(QUERIES[0]!).matches ? 4 : matchMedia(QUERIES[1]!).matches ? 2 : 1), () => 4);

/** About how tall a group stands, in pixels: its heading, its pictures, and each dish with the lines its words take. */
const tall = (g: MenuCategory) => 74 + (g.description ? 26 : 0) + (pictured(g).length ? 172 : 0)
  + g.items.reduce((h, i) => h + 14 + 24 * (i.name.length > (i.variants.length ? 21 : 29) ? 2 : 1) + 21 * Math.ceil(((i.description?.length ?? 0) + 8) / 38), 0);
const pictured = (g: MenuCategory) => g.items.filter((i) => itemImage(i)).slice(0, g.items.length > 6 ? 2 : 1);

/** Cuts the run of groups into columns, in order, so the tallest column is as short as it can be. */
function columnsOf(groups: MenuCategory[], n: number): MenuCategory[][] {
  if (groups.length <= n) return groups.map((g) => [g]);
  let low = Math.max(...groups.map(tall)); let high = groups.reduce((s, g) => s + tall(g), 0);
  const fill = (cap: number) => {
    const cols: MenuCategory[][] = [[]]; let h = 0;
    for (const g of groups) { if (h && h + tall(g) > cap) { cols.push([]); h = 0; } cols.at(-1)!.push(g); h += tall(g); }
    return cols;
  };
  for (let i = 0; i < 24; i++) { const mid = (low + high) / 2; if (fill(mid).length <= n) high = mid; else low = mid; }
  return fill(high);
}

export function MenuPage() {
  const { menu: m } = useReadable(menu);
  const c = useContent();
  // An address with a group in it (/menu#g-beef) goes there once the menu is on the page.
  const ready = !!m;
  useEffect(() => { if (ready && location.hash.length > 1) goTo(location.hash.slice(1)); }, [ready]);
  return (
    <div className="menu-page">
      <h1 className="sr-only">The whole menu</h1>
      {m ? <><Tabs menu={m} /><Sheets menu={m} notice={c.on('notice.show') ? c.text('notice.text') : ''} /></> : <p className="menu-wait" role="status">Unfolding the menu…</p>}
    </div>
  );
}

function Sheets({ menu: m, notice }: { menu: Menu; notice: string }) {
  const hant = useHant();
  const n = useColumns();
  const { ranges } = count(m);
  // The groups in order, in runs: dish lists fill columns; the ruled tables between them span the sheet.
  const runs = useMemo(() => {
    const out: { look: string; groups: MenuCategory[] }[] = [];
    for (const g of m.categories) {
      if (!ranges.has(g.id)) continue;
      const { look } = hant.group(g.name);
      if (out.at(-1)?.look !== look) out.push({ look, groups: [] });
      out.at(-1)!.groups.push(g);
    }
    return out;
  }, [m, ranges, hant]);
  return (
    <>
      <p className="menu-key">{notice && <strong>{notice}</strong>} <span><Chile /> is hot. Tap a dish to choose size, rice and sauce.</span></p>
      {runs.map((r) => (r.look === 'table'
        ? <Tables key={r.groups[0]!.id} menu={m} only={r.groups.map((g) => g.id)} />
        : (
          <div key={r.groups[0]!.id} className={`columns${r.groups.length === 1 ? ' is-one' : ''}`} style={{ ['--cols' as string]: n }}>
            {columnsOf(r.groups, n).map((col, i) => <div key={i} className="column">{col.map((g) => <Group key={g.id} group={g} menu={m} wide={r.groups.length === 1} />)}{n > 1 && r.groups.length > 1 && <Filler groups={col} at={i} end={i === n - 1} />}</div>)}
          </div>
        )))}
    </>
  );
}

/**
 * Columns end where their groups end. A column that stops well short of the longest one is finished the way a
 * printed menu is: the pails, a dish not pictured above, the delivery areas, or the telephone number again.
 * It is shown only where there is room for it (a container query).
 */
function Filler({ groups: col, at, end }: { groups: MenuCategory[]; at: number; end: boolean }) {
  const pails = useContent().image('visit.image');
  const { ordering: s } = useReadable(menu);
  const spare = col.flatMap((g) => g.items.filter((i) => itemImage(i) && !pictured(g).includes(i)))[0];
  const areas = s?.methods.delivery.enabled ? s.methods.delivery.zones ?? [] : [];
  if (at === 0 && pails) return <div className="filler" aria-hidden="true"><div><Pic path={pails.path} w={pails.w} sizes="22vw" /></div></div>;
  if (end && s?.business.phone) {
    return (
      <div className="filler is-words"><div>
        <a className="again" href={`tel:${s.business.phone}`}>
          <span className="sr-only">Call {phone(s.business.phone)}</span>
          <b aria-hidden="true">{groups(s.business.phone).map((g, i) => <span key={i} style={{ ['--own' as string]: width(g) }}>{g}</span>)}</b>
        </a>
      </div></div>
    );
  }
  if (spare) return <div className="filler" aria-hidden="true"><div><DishPic item={spare} sizes="25vw" /></div></div>;
  if (!areas.length) return null;
  return (
    <div className="filler is-words"><div>
      <h2>Delivery</h2>
      <p>About {s!.methods.delivery.prepMinutes} minutes.</p>
      <Areas zones={areas} currency={s!.currency} />
    </div></div>
  );
}

function Group({ group: g, menu: m, wide }: { group: MenuCategory; menu: Menu; /** Alone in its run: set across the whole sheet. */ wide: boolean }) {
  const all = count(m);
  const { openDish } = useUi();
  const hant = useHant().group(g.name).hant;
  const id = groupId(g);
  const dishes = g.items.map((i) => all.byId.get(i.id)!).filter(Boolean);
  const sizes = wide ? null : sharedSizes(dishes);
  const pics = pictured(g).map((i) => all.byId.get(i.id)!);
  const when = soldWhen(g);
  return (
    <section id={id} className="group" aria-labelledby={`${id}-h`}>
      <header>
        <h2 id={`${id}-h`} tabIndex={-1}>{g.name}</h2>
        <Hant className="hant head-hant">{hant}</Hant>
        {(g.description || when) && <p>{[g.description, when && `${when}.`].filter(Boolean).join(' ')}</p>}
      </header>
      {pics.length > 0 && (
        <div className={`inserts is-${pics.length}`}>
          {pics.map((d: Numbered) => (
            <button key={d.item.id} type="button" onClick={() => openDish(d)} aria-label={`${d.n}, ${d.item.name}`} aria-haspopup="dialog">
              <DishPic item={d.item} sizes={pics.length > 1 ? '(max-width: 699px) 50vw, 200px' : '(max-width: 699px) 80vw, 320px'} /><span aria-hidden="true">{d.n}</span>
            </button>
          ))}
        </div>
      )}
      {sizes && <p className="sizes" aria-hidden="true">{sizes.map((s) => <span key={s}>{s}</span>)}</p>}
      <ol className={`lines${sizes ? ' has-sizes' : ''}`} start={dishes[0]?.n}>{dishes.map((d) => <DishLine key={d.item.id} dish={d} menu={m} sizes={sizes} />)}</ol>
    </section>
  );
}

/** The index tabs: where each group's numbers begin and end, and where you are now. */
function Tabs({ menu: m }: { menu: Menu }) {
  const { ranges } = count(m);
  const groups = m.categories.filter((g) => ranges.has(g.id));
  const [here, setHere] = useState('');
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const ids = groups.map(groupId);
    let raf = 0;
    const look = () => {
      raf = 0;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 60;
      // Columns stand side by side, so "here" is the group whose top is nearest above the line.
      let best = ''; let top = -Infinity;
      for (const id of ids) { const r = document.getElementById(id)?.getBoundingClientRect(); if (r && r.top <= line && r.bottom > line && r.top > top) { best = id; top = r.top; } }
      setHere(best);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(look); };
    look();
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m]);
  useEffect(() => {
    const b = bar.current?.querySelector('ul'); const a = b?.querySelector<HTMLElement>('[aria-current]');
    if (b && a) b.scrollTo({ left: a.offsetLeft - b.clientWidth / 2 + a.offsetWidth / 2, behavior: calm() ? 'auto' : 'smooth' });
  }, [here]);
  return (
    <nav ref={bar} className="tabs" aria-label="Groups of the menu">
      <ul>
        {groups.map((g) => {
          const [from, to] = ranges.get(g.id)!;
          return <li key={g.id}><MenuLink id={groupId(g)} aria-current={here === groupId(g) ? 'true' : undefined}><span className="fig">{from}–{to}</span> {g.name}</MenuLink></li>;
        })}
      </ul>
    </nav>
  );
}
