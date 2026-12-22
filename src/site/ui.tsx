// What every page can ask of the frame, and the few small parts they all share.
import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import type { Numbered } from '../lib/numbers';
import { itemImage, picture } from '../lib/images';
import { navigate } from '../lib/router';

export type Ui = {
  /** The order slip of one dish. */
  openDish(dish: Numbered): void;
  openOrder(): void;
  openKeypad(): void;
  /** Straight into the order, as the engine's defaults have it; the slip when it needs an answer first. */
  add(dish: Numbered, variantId?: string): boolean;
};
export const UiContext = createContext<Ui | null>(null);
export function useUi(): Ui {
  const ui = useContext(UiContext);
  if (!ui) throw new Error('useUi outside <Layout>');
  return ui;
}

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const plainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0);

/** Scrolls to a group of the menu and moves keyboard focus to its heading (without a second jump). */
export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  document.getElementById(`${id}-h`)?.focus({ preventScroll: true });
  return true;
}
/** To the menu, or to one group of it. */
export function MenuLink({ id, className, children, onClick, ...rest }: { id?: string; className?: string; children: ReactNode; onClick?(): void; 'aria-current'?: 'true' }) {
  const href = id ? `/menu#${id}` : '/menu';
  return (
    <a href={href} className={className} {...rest} onClick={(e) => {
      if (!plainClick(e)) return;
      e.preventDefault();
      onClick?.();
      if (id && location.pathname === '/menu' && goTo(id)) return;
      navigate(href);
    }}>{children}</a>
  );
}

type PicProps = { path: string; w?: number; alt?: string; sizes: string; className?: string; eager?: boolean; high?: boolean; width?: number; height?: number };
/** One picture: AVIF first, then WebP, then the plain file. */
export function Pic({ path, w, alt = '', sizes, className, eager, high, width, height }: PicProps) {
  const p = picture({ path, w });
  if (!p) return null;
  return (
    <picture className={className}>
      {p.avifSrcSet && <source type="image/avif" srcSet={p.avifSrcSet} sizes={sizes} />}
      <img src={p.src} srcSet={p.srcSet} sizes={sizes} alt={alt} width={width} height={height} loading={eager ? 'eager' : 'lazy'} decoding={high ? 'sync' : 'async'} fetchPriority={high ? 'high' : undefined} draggable={false} />
    </picture>
  );
}
/** A cut-out stands on the paper by itself; an ordinary photograph is laid on it as a rectangle. */
export const isCutout = (item: MenuItem) => /\.(png|webp)$/i.test(itemImage(item) ?? '');
export function DishPic({ item, sizes, className = '', eager, high, alt }: { item: MenuItem; sizes: string; className?: string; eager?: boolean; high?: boolean; alt?: string }) {
  const path = itemImage(item);
  return path ? <Pic path={path} sizes={sizes} alt={alt} eager={eager} high={high} className={`dish-pic ${isCutout(item) ? 'is-cut' : 'is-photo'} ${className}`} /> : null;
}

export const Hant = ({ children, className = 'hant' }: { children: string; className?: string }) => (children ? <span className={className} lang="zh-Hant">{children}</span> : null);
export const Chile = () => <span className="chile"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.600 3.800c.2-1.200 1-2.200 2.400-2.600l.5 1c-1 .3-1.500 1-1.600 1.700 1.500.4 2.300 1.500 2.100 3.100C12.600 10.800 9 14.200 2.600 14.800c-.6 0-.8-.7-.2-1C6 12 6.900 9.800 7.100 7c.1-1.900 1-3 2.500-3.200z" /></svg><span className="sr-only">hot</span></span>;

export function CloseButton({ onClick, label = 'Close' }: { onClick(): void; label?: string }) {
  return (
    <button type="button" className="sq close" aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg>
    </button>
  );
}
export function Stepper({ value, label, onLess, onMore, max, removes }: { value: number; label: string; onLess(): void; onMore(): void; max?: number; /** In the order: what one fewer than one does. */ removes?: string }) {
  const last = value <= 1;
  return (
    <div className="stepper" role="group" aria-label={removes ? `Quantity of ${removes}` : label}>
      <button type="button" className="sq" disabled={last && !removes} onClick={onLess} aria-label={removes ? (last ? `Remove ${removes}` : `One fewer ${removes}`) : 'One fewer'}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d={last && removes ? 'M5 5l10 10M15 5L5 15' : 'M4 10h12'} /></svg>
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" className="sq" disabled={max !== undefined && value >= max} onClick={onMore} aria-label={removes ? `One more ${removes}` : 'One more'}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
      </button>
    </div>
  );
}
