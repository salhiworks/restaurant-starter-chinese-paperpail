// The frame of every page. Along the top edge the sheet is printed in four quarters that keep to the
// folds: the name, the menu, how long it takes, your order. On a phone the last three are under the thumb.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MODE_NOTICES } from '@profitstudio/restaurant-engine';
import { createItemSelection } from '@profitstudio/restaurant-engine/storefront';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { demo, isSimulated } from '../lib/engine';
import { money, phone } from '../lib/format';
import { isBundledPicture, itemImage } from '../lib/images';
import { byName, count, type Count, type Numbered } from '../lib/numbers';
import { Link, navigate, usePath } from '../lib/router';
import { cart, forgetMyOrders, menu } from '../lib/store';
import { CartPanel } from './Cart';
import { AddButtons } from './Dish';
import { DishCaption, Stage } from './Front';
import { Keypad } from './Keypad';
import { Slip } from './Slip';
import { statusWords } from './Status';
import { CloseButton, MenuLink, UiContext, type Ui } from './ui';
import { Unfold } from './Unfold';

/**
 * Demo and preview only: what this website is, in the engine's words, at the foot of every page.
 * Nothing sits over the website itself (docs/DEMO-PRESENTATION.md): the checkout says it again
 * above "Place order". Callers branch on the build-time constant, so production never contains it.
 */
function DemoNotice() {
  const n = MODE_NOTICES[__RESTAURANT_MODE__ === 'demo' ? 'demo' : 'preview'];
  return <p className="foot-demo"><strong>{n.title}.</strong> {n.body}</p>;
}

export const PAGES = [{ to: '/one-sheet', label: 'One sheet, folded' }, { to: '/visit', label: 'The shop and hours' }, { to: '/track', label: 'Track an order' }];
/** Pages where the order is already the whole page. */
const ORDER_PAGES = ['/cart', '/checkout', '/order-placed'];
const SITE_IMAGES = ['poster.wide', 'poster.tall', 'story.image', 'visit.image'];

export function Layout({ children }: { children: ReactNode }) {
  const { itemCount, lines } = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const path = usePath().replace(/\/+$/, '') || '/';
  const c = useContent();
  const usesBundled = useMemo(() => !isSimulated && (
    SITE_IMAGES.some((id) => isBundledPicture(c.image(id)?.path))
    || (m?.categories ?? []).some((cat) => cat.items.some((i) => isBundledPicture(itemImage(i))))
  ), [c, m]);
  const name = c.text('brand.name');
  // A display estimate from the engine's own line estimates; checkout shows the engine's quote.
  const estimate = useMemo(() => lines.reduce((n, l) => n + l.display.unitEstimate * l.quantity, 0), [lines]);
  const currency = m?.currency; // the engine's, once the menu has loaded
  const last = m ? count(m).all.length : 0;

  const [orderOpen, setOrderOpen] = useState(false);
  const [padOpen, setPadOpen] = useState(false);
  const [open, setOpen] = useState<Numbered | null>(null);
  const [toast, setToast] = useState<{ id: number; name?: string; text?: string } | null>(null);
  const timer = useRef(0);
  const say = useCallback((t: { name?: string; text?: string }) => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), ...t });
    timer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);
  const openOrder = useCallback(() => {
    setToast(null); setPadOpen(false);
    if (location.pathname === '/checkout') { navigate('/cart'); return; } // checkout re-quotes when it opens again
    setOrderOpen(true);
  }, []);
  const openKeypad = useCallback(() => setPadOpen(true), []);
  const openDish = useCallback((d: Numbered) => { setPadOpen(false); setOpen(d); }, []);
  const add = useCallback((d: Numbered, variantId?: string) => {
    const s = createItemSelection(d.item);
    if (variantId) s.chooseVariant(variantId);
    const line = s.confirm();
    if (!line) { openDish(d); return false; }
    cart.add(line);
    say({ name: line.display.variantName ? `${d.item.name}, ${line.display.variantName.toLowerCase()}` : d.item.name });
    return true;
  }, [openDish, say]);
  const ui = useMemo<Ui>(() => ({ openDish, openOrder, openKeypad, add }), [openDish, openOrder, openKeypad, add]);
  useEffect(() => { setOrderOpen(false); setPadOpen(false); setOpen(null); }, [path]);

  // Demo and preview: the demo back to its fixture, in this browser only. Production folds it away.
  const resetDemo = __RESTAURANT_MODE__ !== 'production' ? () => {
    if (!demo || !confirm('Reset the demo? Orders and changes made in this browser are removed.')) return;
    demo.reset(); cart.clear(); forgetMyOrders(); void menu.load();
    navigate('/');
    document.getElementById('main')?.focus({ preventScroll: true });
    say({ text: 'The demo is reset.' });
  } : undefined;

  const ordersHere = ORDER_PAGES.includes(path);
  const items = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  const status = ordering ? statusWords(ordering) : null;
  const a = ordering?.business.address;
  const links = c.list('footer.links').map((x) => x.link as { href: string; label?: string } | null).filter((l): l is { href: string; label?: string } => !!l);
  const orderWords = itemCount
    ? <><span>Your order</span> <span className="order-n" key={itemCount}><span aria-hidden="true">{itemCount}</span><span className="sr-only">{items}</span></span>{currency && <> <span className="fig">{money(estimate, currency)}</span></>}</>
    : <span>Your order</span>;

  return (
    <UiContext.Provider value={ui}>
      <div className="site sheet" data-path={path === '/' ? 'home' : path.slice(1)} data-order={ordersHere ? 'page' : undefined}>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <Link to="/" className={`top-name${name.length > 14 ? ' is-long' : ''}${/\S{13,}/.test(name) ? ' long-word' : ''}${name.length > 24 ? ' long-name' : ''}`}>{name}<span className="sr-only">, home</span></Link>
          <nav className="top-menu" aria-label="Main"><MenuLink aria-current={path === '/menu' ? 'true' : undefined}>Menu{last > 0 && <> <span className="fig">1–{last}</span></>}</MenuLink><Link to="/visit" aria-current={path === '/visit' ? 'page' : undefined}>Hours</Link></nav>
          <p className="top-status">{status && (status.tone === 'open' ? status.detail : `${status.head}.`)}</p>
          {ordersHere ? <span className="top-order" /> : <button type="button" className="top-order" onClick={openOrder} aria-haspopup="dialog">{orderWords}</button>}
        </header>

        <main id="main" tabIndex={-1}>{children}</main>

        <footer className="foot">
          <div className="foot-a">
            <p className="foot-name">{name}</p>
            {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
            {ordering?.business.phone && <a href={`tel:${ordering.business.phone}`}>{phone(ordering.business.phone)}</a>}
          </div>
          <nav aria-label="Pages" className="foot-b"><MenuLink>Menu</MenuLink>{PAGES.map((n) => <Link key={n.to} to={n.to} aria-current={path === n.to ? 'page' : undefined}>{n.label}</Link>)}</nav>
          <div className="foot-b">
            {links.map((l, i) => <a key={i} href={l.href} rel="noopener">{l.label || l.href.replace(/^(mailto|tel):/, '')}</a>)}
            <Link to="/admin">{__RESTAURANT_MODE__ === 'demo' ? 'Demo dashboard' : 'Restaurant dashboard'}</Link>
            {__RESTAURANT_MODE__ !== 'production' && <button type="button" onClick={resetDemo}>{MODE_NOTICES.demo.reset}</button>}
          </div>
          <div className="foot-notes">
            {c.text('footer.note') && <p>{c.text('footer.note')}</p>}
            {__RESTAURANT_MODE__ !== 'production' && <DemoNotice />}
            {/* The bundled pictures are AI illustrations: the demo and preview always say so; a live site
                only while it still shows one of them. */}
            {isSimulated
              ? <p>The food images are AI illustrations made for this demo.</p>
              : usesBundled && <p>Illustrative food pictures made with AI.</p>}
          </div>
        </footer>

        {/* Under the thumb on a phone, on every page but the ones that end the order. */}
        {!ordersHere && (
          <div className="thumb" role="group" aria-label="Order">
            <MenuLink>Menu</MenuLink>
            <button type="button" onClick={openKeypad} aria-haspopup="dialog">
              <svg viewBox="0 0 24 24" aria-hidden="true">{[5, 12, 19].flatMap((y) => [5, 12, 19].map((x) => <rect key={`${x}${y}`} x={x - 2.300} y={y - 2.300} width="4.600" height="4.600" />))}</svg> Number
            </button>
            <button type="button" className={`thumb-order${itemCount ? ' has-items' : ''}`} onClick={openOrder} aria-haspopup="dialog">{orderWords}</button>
          </div>
        )}

        <Drawer open={orderOpen} onClose={() => setOrderOpen(false)} className="order-window" label="cart-title">{(close) => <CartPanel onClose={close} />}</Drawer>
        <Drawer open={padOpen} onClose={() => setPadOpen(false)} className="pad-window" label="pad-title">{(close) => <PadWindow onClose={close} />}</Drawer>
        {open && m && <Slip dish={open} menu={m} onClose={(added) => { setOpen(null); if (added) say({ name: added }); }} />}

        <div className="toast-at" role="status" aria-live="polite">
          {toast && (
            <div className="toast" key={toast.id}>
              {toast.name
                ? <><p><strong>{toast.name}</strong> is in your order.</p><button type="button" onClick={openOrder}>See order</button></>
                : <p>{toast.text}</p>}
            </div>
          )}
        </div>
      </div>
      {path === '/' && c.on('front.unfold') && <Unfold name={name} ready={!!m && !!ordering} />}
    </UiContext.Provider>
  );
}

const NONE: Count = { all: [], byId: new Map(), ranges: new Map() };
function PadWindow({ onClose }: { onClose(): void }) {
  const { menu: m } = useReadable(menu);
  const [typed, setTyped] = useState('');
  const usual = byName(m ? count(m) : NONE, useContent().text('front.dish'));
  return (
    <div className="window-in">
      <header className="window-head"><h2 id="pad-title" className="sr-only">Order by number</h2><CloseButton onClick={onClose} /></header>
      {m && (
        <Keypad menu={m} value={typed} onChange={setTyped} onEntered={() => setTyped('')} inWindow>
          {(found) => { const dish = found ?? (typed ? null : usual); return (
            <div className="pad-dish">
              {dish ? <><Stage key={dish.item.id} dish={dish} sizes="60vw" /><div className="front-cap"><DishCaption dish={dish} /><AddButtons dish={dish} menu={m} onAdded={() => setTyped('')} /></div></> : <p>{typed ? `The menu goes up to ${count(m).all.length}.` : 'Every dish on the menu has one.'}</p>}
            </div>
          ); }}
        </Keypad>
      )}
    </div>
  );
}

function Drawer({ open, onClose, className, label, children }: { open: boolean; onClose(): void; className: string; label: string; children(close: () => void): ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); d.querySelector<HTMLElement>('[data-focus]')?.focus(); }
    if (!open && d.open) d.close();
  }, [open]);
  const close = () => ref.current?.close();
  return (
    <dialog ref={ref} className={`window ${className}`} aria-labelledby={label} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      {open && children(close)}
    </dialog>
  );
}
