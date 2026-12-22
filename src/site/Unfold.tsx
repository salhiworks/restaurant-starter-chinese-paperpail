// The menu unfolds, once per visit. The sheet arrives as a folded packet, red outside; it opens in
// half, then in quarters (on a phone, in thirds, downwards). The first screen is copied into narrow
// strips hinged to one another, so the paper bends where it is held back and settles flat, and every
// strip takes its light from its own angle. It lies over a page that is already complete. The first
// tap, key or scroll ends it: a key still does its work, a tap on the paper does nothing else, so no one
// adds a dish they could not see. A phone's bar with the order in it stays on top and works throughout. With reduced motion it never starts.
import { useLayoutEffect, useRef, useState } from 'react';
import { calm } from './ui';

const SEEN = 'paperpail:unfolded';
const seen = () => { try { return sessionStorage.getItem(SEEN) === '1'; } catch { return true; } };
const mark = () => { try { sessionStorage.setItem(SEEN, '1'); } catch { /* storage refused: it plays again next time */ } };
export const willUnfold = () => !calm() && !seen() && window.scrollY < 4 && !location.hash && document.visibilityState === 'visible';

const HOLD = 160;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** Slow to lift, quick over the top, soft to land. */
const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

export function Unfold({ name, ready }: { name: string; /** The first screen is on the page and can be copied. */ ready: boolean }) {
  const [on, setOn] = useState(willUnfold);
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!on) return;
    const end = () => { mark(); setOn(false); };
    const opts = { capture: true, passive: true } as const;
    const kinds = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'resize'] as const;
    for (const k of kinds) window.addEventListener(k, end, opts);
    // Until the menu has loaded there is nothing to order, so the folded packet may wait for it; not for longer than this.
    const late = window.setTimeout(() => { if (!root.current?.dataset.going) end(); }, 2600);
    return () => { window.clearTimeout(late); for (const k of kinds) window.removeEventListener(k, end, opts); };
  }, [on]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!on || !ready || !el) return;
    let stop = () => {}; let alive = true;
    const go = () => { if (alive) stop = play(el, name, () => { mark(); setOn(false); }); };
    void Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 350))]).then(go);
    return () => { alive = false; stop(); };
  }, [on, ready, name]);

  if (!on) return null;
  return <div ref={root} className="unfold" aria-hidden="true"><div className="unfold-cover is-still"><b>{name}</b></div></div>;
}

/** A strip, and for each of its sides two shadows: one lies along its first edge, one along its second. */
type Strip = { el: HTMLDivElement; front: HTMLElement[]; back: HTMLElement[] };

function play(root: HTMLDivElement, name: string, done: () => void): () => void {
  const W = document.documentElement.clientWidth; const H = window.innerHeight;
  const tall = W < 700; // a phone's menu is folded across, a wide one along
  const panels = tall ? 3 : 4; const base = 1; const per = tall ? 5 : 6;
  const long = tall ? H : W; const P = long / panels; const s = P / per;
  const source = [document.querySelector('.top'), document.querySelector('.front')].filter(Boolean) as HTMLElement[];
  const copy = () => {
    const page = document.createElement('div'); page.className = 'unfold-page sheet'; page.style.width = `${W}px`; page.style.height = `${H}px`;
    for (const x of source) {
      const k = x.cloneNode(true) as HTMLElement;
      k.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); k.removeAttribute('id');
      page.append(k);
    }
    page.inert = true;
    return page;
  };
  root.dataset.going = '1';
  root.textContent = '';
  const table = document.createElement('div'); table.className = 'unfold-table'; root.append(table);
  const shadow = document.createElement('div'); shadow.className = 'unfold-shadow'; root.append(shadow);
  const world = document.createElement('div'); world.className = 'unfold-world'; root.append(world);
  const strips: Strip[] = [];
  const first = copy();
  for (let p = 0; p < panels; p++) for (let i = 0; i < per; i++) {
    const n = p * per + i;
    const el = document.createElement('div'); el.className = 'unfold-strip';
    const size = `${s + 0.7}px`;
    if (tall) { el.style.width = `${W}px`; el.style.height = size; el.style.transformOrigin = '50% 0'; } else { el.style.width = size; el.style.height = `${H}px`; el.style.transformOrigin = '0 50%'; }
    const front = document.createElement('div'); front.className = 'unfold-face';
    const page = n ? (first.cloneNode(true) as HTMLElement) : first;
    page.style.transform = tall ? `translateY(${-n * s}px)` : `translateX(${-n * s}px)`;
    front.append(page);
    const back = document.createElement('div'); back.className = 'unfold-face unfold-back'; back.style.transform = tall ? 'rotateX(180deg)' : 'rotateY(180deg)';
    // The outside of the menu is printed solid; the name is on the panel that lies on top.
    if (p === (tall ? 0 : 2)) {
      const cover = document.createElement('div'); cover.className = 'unfold-cover'; const b = document.createElement('b'); b.textContent = name; cover.append(b);
      cover.style.width = tall ? `${W}px` : `${P}px`; cover.style.height = tall ? `${P}px` : `${H}px`;
      cover.style.transform = tall ? `translateY(${-(per - 1 - i) * s}px)` : `translateX(${-(per - 1 - i) * s}px)`;
      back.append(cover);
    }
    const shade = (face: HTMLElement) => [0, 1].map((k) => { const s2 = document.createElement('i'); s2.style.background = `linear-gradient(${tall ? (k ? 'to top' : 'to bottom') : k ? 'to left' : 'to right'}, var(--dark), transparent)`; face.append(s2); return s2; });
    const fs = shade(front); const bs = shade(back).reverse(); // the back is turned over, so its edges change places
    // Where the sheet was cut, the white of the paper shows beside the ink.
    if (p !== base && i === (p === 0 ? 0 : per - 1) && (p === 0 || p === panels - 1)) back.classList.add(tall ? (p ? 'is-cut-top' : 'is-cut-bottom') : p ? 'is-cut-left' : 'is-cut-right');
    el.append(front, back); world.append(el);
    strips.push({ el, front: fs, back: bs });
  }
  const A = tall ? 620 : 560; const B = tall ? 620 : 680; const lap = 220;
  const total = HOLD + A + B - lap;
  let t0 = 0; let handle = 0;
  const place = (x: Strip, along: number, up: number, angle: number) => {
    const deg = (angle * 180) / Math.PI;
    x.el.style.transform = tall ? `translate3d(0,${along}px,${up}px) rotateX(${deg}deg)` : `translate3d(${along}px,0,${up}px) rotateY(${-deg}deg)`;
  };
  // Light from the upper left: paper darkens as it turns from it. Each edge takes the angle halfway to its
  // neighbour, so the light runs smoothly over the bend.
  const light = (panel: number, angles: number[]) => {
    for (let i = 0; i < per; i++) {
      const x = strips[panel * per + i]!; const here = angles[i]!;
      const edges = [((angles[i - 1] ?? here) + here) / 2, ((angles[i + 1] ?? here) + here) / 2];
      edges.forEach((angle, k) => {
        x.front[k]!.style.opacity = String(Math.min(0.56, Math.max(0, 0.95 - Math.max(0, Math.cos(angle + 0.32))) * 0.58));
        x.back[k]!.style.opacity = String(Math.min(0.5, Math.max(0, 0.95 - Math.max(0, -Math.cos(angle - 0.32))) * 0.5));
      });
    }
  };
  const frame = (now: number) => {
    if (!t0) t0 = now;
    const t = now - t0;
    const a = clamp((t - HOLD) / A); const b = clamp((t - HOLD - A + lap) / B);
    const ea = ease(a); const eb = ease(b);
    // The free end trails the fold: most in the middle of the turn, none at rest.
    const lagA = Math.sin(Math.PI * ea) * 1.15; const lagB = Math.sin(Math.PI * eb) * 1.25;
    // The packet starts in the middle of the window and slides as the sheet grows.
    const shift = tall ? 0 : ((1 - ea) * P) / 2;
    const chain = (panel: number, from: number, up0: number, angleAt: (i: number) => number, dir: 1 | -1) => {
      let x = from; let z = up0; const angles: number[] = [];
      for (let i = 0; i < per; i++) {
        const angle = angleAt(i);
        if (dir === 1) angles[i] = angle; else angles[per - 1 - i] = -angle;
        if (dir === 1) { place(strips[panel * per + i]!, x, z, angle); x += Math.cos(angle) * s; z += Math.sin(angle) * s; }
        else { const g = strips[panel * per + (per - 1 - i)]!; x -= Math.cos(angle) * s; z += Math.sin(angle) * s; place(g, x, z, -angle); }
      }
      light(panel, angles);
      return { x, z };
    };
    const flat = () => 0;
    const bend = (e: number, lag: number) => (i: number) => Math.min(Math.PI, Math.PI * (1 - e) + lag * (i / (per - 1)) ** 1.4 * (1 - 0.15 * e));
    chain(base, base * P + shift, 0, flat, 1);
    if (tall) {
      // Thirds: the top flap (the cover) lifts first, then the bottom one drops.
      chain(0, P, 3 * (1 - ea), bend(ea, lagA), -1);
      chain(2, 2 * P, 1.5 * (1 - eb), bend(eb, lagB), 1);
    } else {
      // Quarters: the half on top opens to the right, then both outer panels swing out.
      const mid = chain(2, 2 * P + shift, 3 * (1 - ea), bend(ea, lagA), 1);
      const two = bend(ea, lagA); const last = bend(eb, lagB);
      // The outer quarter lies under the one it is folded to, until they have both turned over.
      chain(3, mid.x, mid.z - 1.5 * Math.cos(Math.PI * ea) * (1 - eb), (i) => (1 - eb) * two(per - 1 - i) + eb * two(per - 1) + last(i), 1);
      chain(0, P + shift, 0.8 * (1 - eb), last, -1);
    }
    const start = tall ? P * (1 - ea) : P * (1.5 - ea * 0.5) - P * eb; const stop = tall ? 2 * P + P * eb : P * 2.5 + ea * P * 0.5 + P * eb;
    shadow.style.transform = tall ? `translateY(${start}px) scaleY(${(stop - start) / H})` : `translateX(${start}px) scaleX(${(stop - start) / W})`;
    if (t < total) { handle = requestAnimationFrame(frame); return; }
    root.classList.add('is-done');
    window.setTimeout(done, 130);
  };
  handle = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(handle);
}
