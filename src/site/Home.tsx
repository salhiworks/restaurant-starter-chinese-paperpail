// The front page, top to bottom: the front of the menu, one enormous picture, what is inside (the
// index of groups), the dishes people point at, and the two ruled tables.
import { useEffect, useRef, type CSSProperties } from 'react';
import type { Menu } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { useHant } from '../lib/hant';
import { itemImage, picture } from '../lib/images';
import { byName, count, groupId, sameName, type Numbered } from '../lib/numbers';
import { menu } from '../lib/store';
import { AddButtons, DishTable } from './Dish';
import { Front } from './Front';
import { soldWhen } from './Status';
import { DishPic, Hant, isCutout, MenuLink, useUi } from './ui';

export function Home() {
  const { menu: m } = useReadable(menu);
  return (
    <>
      <Front />
      <Poster menu={m ?? null} />
      {m && <><Inside menu={m} /><ByEye menu={m} /><Tables menu={m} /></>}
    </>
  );
}

function Poster({ menu: m }: { menu: Menu | null }) {
  const c = useContent();
  const wide = c.image('poster.wide'); const tall = c.image('poster.tall') ?? wide;
  const hant = useHant();
  const dish = m ? byName(count(m), c.text('poster.dish')) : null;
  if (!wide && !tall) return null;
  const w = picture(wide ?? tall); const t = picture(tall);
  return (
    <section className="poster" aria-label={dish?.item.name ?? wide?.alt}>
      <picture>
        {t?.avifSrcSet && <source media="(max-aspect-ratio: 1/1)" type="image/avif" srcSet={t.avifSrcSet} sizes="100vw" />}
        {t && <source media="(max-aspect-ratio: 1/1)" srcSet={t.srcSet ?? t.src} sizes="100vw" />}
        {w?.avifSrcSet && <source type="image/avif" srcSet={w.avifSrcSet} sizes="100vw" />}
        <img src={w?.src} srcSet={w?.srcSet} sizes="100vw" alt={(wide ?? tall)?.alt ?? ''} loading="lazy" decoding="async" draggable={false} />
      </picture>
      {m && dish && (
        <div className="poster-say">
          <p className="poster-n" aria-hidden="true">{dish.n}</p>
          <h2><span className="sr-only">{dish.n}. </span>{dish.item.name}</h2>
          <Hant>{hant.dish(dish.item.name)}</Hant>
          <AddButtons dish={dish} menu={m} />
        </div>
      )}
    </section>
  );
}

/** What is inside: every group of the menu with its character and its numbers. */
function Inside({ menu: m }: { menu: Menu }) {
  const { ranges, all } = count(m);
  const hant = useHant();
  const c = useContent();
  const shown = m.categories.filter((x) => ranges.has(x.id));
  // The panels left over at the end of the last row hold a dish that is not on this page yet.
  const taken = [c.text('front.dish'), c.text('poster.dish'), ...c.list('eye.list').map((x) => String(x.name))];
  const rest = (4 - (shown.length % 4)) % 4;
  const extra = rest ? all.find((d) => d.n > all.length / 4 && isCutout(d.item) && !taken.some((t) => sameName(t, d.item.name))) : null;
  return (
    <nav className="inside" aria-labelledby="inside-h">
      <h2 id="inside-h" className="sr-only">Inside the menu</h2>
      <ul>
        {shown.map((g) => {
          const [from, to] = ranges.get(g.id)!;
          const h = hant.group(g.name).hant;
          return (
            <li key={g.id}>
              <MenuLink id={groupId(g)}>
                <span className="inside-hant" lang={h ? 'zh-Hant' : undefined} aria-hidden="true" style={{ ['--n' as string]: Math.max(1, h.length) } as CSSProperties}>{h || from}</span>
                <span className="inside-name">{g.name}</span>
                <span className="inside-n fig">{from}–{to}</span>
              </MenuLink>
            </li>
          );
        })}
        {extra && <li className="inside-pic" aria-hidden="true" style={{ gridColumn: `span ${rest}` }}><DishPic item={extra.item} sizes="50vw" /></li>}
      </ul>
    </nav>
  );
}

/** The dishes people point at: cut out and laid on the sheet, bigger than their places. */
function ByEye({ menu: m }: { menu: Menu }) {
  const c = useContent();
  const { openDish } = useUi();
  const all = count(m);
  const hant = useHant();
  const shown = c.list('eye.list').map((x) => byName(all, String(x.name))).filter((d): d is Numbered => !!d && !!itemImage(d.item));
  if (!shown.length) return null;
  return (
    <section className="eye" aria-labelledby="eye-h">
      <h2 id="eye-h">Or just point</h2>
      <ul>
        {shown.map((d) => (
          <li key={d.item.id}>
            <button type="button" onClick={() => openDish(d)} aria-haspopup="dialog">
              <DishPic item={d.item} sizes="(max-width: 699px) 80vw, (max-width: 1099px) 60vw, 48vw" />
              <span className="eye-n">{d.n}</span>
              <span className="eye-name">{d.item.name}</span>
              <Hant>{hant.dish(d.item.name)}</Hant>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The groups set as ruled tables (combination plates, lunch), side by side, each with its picture. */
export function Tables({ menu: m, only }: { menu: Menu; only?: string[] }) {
  const hant = useHant();
  const all = count(m);
  const groups = m.categories.filter((g) => all.ranges.has(g.id) && (only ? only.includes(g.id) : hant.group(g.name).look === 'table'));
  if (!groups.length) return null;
  return (
    <div className="tables" data-n={groups.length}>
      {groups.map((g, i) => {
        const dishes = all.all.filter((d) => d.category.id === g.id);
        const pictured = dishes.find((d) => itemImage(d.item));
        const id = groupId(g);
        const when = soldWhen(g);
        return (
          <section key={g.id} id={id} className={`table-group${i % 2 ? '' : ' is-ink'}`} aria-labelledby={`${id}-h`}>
            {pictured && <Arrive className="table-pic"><DishPic item={pictured.item} sizes="(max-width: 699px) 100vw, 52vw" /></Arrive>}
            <header>
              <h2 id={`${id}-h`} tabIndex={-1}>{g.name}</h2>
              <Hant className="hant head-hant">{hant.group(g.name).hant}</Hant>
              {g.description && <p>{g.description}</p>}
              {when && <p className="table-when">{when}</p>}
            </header>
            <DishTable dishes={dishes} menu={m} label={g.name} />
          </section>
        );
      })}
    </div>
  );
}

/** Slides a little into its place the first time it is seen. It is always there: only its place moves. */
function Arrive({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { el.dataset.in = '1'; io.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}
