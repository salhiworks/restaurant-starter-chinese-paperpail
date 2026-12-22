// The order, written out like the pad by the telephone: how many, which number, what it comes to. Then
// pickup or delivery, when, and the engine's estimate. One panel, in the order window and on /cart.
// Dishes from a group with its own hours (lunch) are checked with the engine's quote before checkout.
import { useEffect, useMemo, useState } from 'react';
import type { FulfillmentMethod, Menu, MenuCategory, OrderingStatus, Quote, QuoteEstimate } from '@profitstudio/restaurant-engine';
import { messageFor, type CartState } from '@profitstudio/restaurant-engine/storefront';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { client } from '../lib/engine';
import { dayLabel, money, price, timeIn } from '../lib/format';
import { count } from '../lib/numbers';
import { navigate } from '../lib/router';
import { cart, menu } from '../lib/store';
import { soldWhen, StatusLine } from './Status';
import { CloseButton, MenuLink, Pic, Stepper } from './ui';

type Slots = OrderingStatus['methods']['pickup']['slots'];
const localDate = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const plusDays = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** The engine lists one day's times per ordering status, so each day ahead (at most a week) is asked for on its own. */
function useDaysAhead(status: OrderingStatus | null): OrderingStatus[] {
  const [days, setDays] = useState<OrderingStatus[]>([]);
  useEffect(() => {
    const ahead = status?.accepting ? Math.min(status.scheduling.daysAhead, 7) : 0;
    if (!status || ahead <= 0) { setDays([]); return; }
    let alive = true;
    Promise.all(Array.from({ length: ahead }, (_, i) => client.getOrderingStatus(plusDays(status.date, i + 1)))).then(
      (rs) => { if (alive) setDays(rs.flatMap((r) => (r.ok ? [r.data] : []))); },
      () => { if (alive) setDays([]); },
    );
    return () => { alive = false; };
  }, [status]);
  return days;
}

/** The sums of an estimate (the order) or the engine's quote (checkout). */
export function Totals({ q, label = 'Total' }: { q: QuoteEstimate | Quote; label?: string }) {
  return (
    <dl className="totals" aria-label={label}>
      <div><dt>Subtotal</dt><dd>{money(q.subtotal, q.currency)}</dd></div>
      {q.method === 'delivery' && <div><dt>Delivery{q.zone ? ` to ${q.zone.name}` : ''}</dt><dd>{q.deliveryFee ? money(q.deliveryFee, q.currency) : 'Free'}</dd></div>}
      {q.tax.amount > 0 && <div><dt>{q.tax.label}{q.tax.included ? ' (included)' : ''}</dt><dd>{money(q.tax.amount, q.currency)}</dd></div>}
      <div className="grand"><dt>{label}</dt><dd>{money(q.total, q.currency)}</dd></div>
    </dl>
  );
}

/**
 * The groups with their own hours that this order draws from, and whether the engine refuses the order at
 * the chosen time because of them (ITEM_NOT_AVAILABLE_AT_TIME). The estimate cannot see time rules; the
 * quote can, so it is asked once the order settles for a moment. The website never decides it.
 */
function useSetHours(c: CartState, m: Menu | null): { groups: MenuCategory[]; refused: boolean } {
  const groups = useMemo(() => (m ? m.categories.filter((g) => g.windows.length && g.items.some((i) => c.lines.some((l) => l.itemId === i.id))) : []), [m, c.lines]);
  const [refused, setRefused] = useState(false);
  const timed = groups.length > 0;
  useEffect(() => {
    if (!timed) { setRefused(false); return; }
    let alive = true;
    const t = window.setTimeout(() => {
      client.quote(cart.toCart()).then(
        (r) => { if (alive) setRefused(!r.ok && r.error.code === 'ITEM_NOT_AVAILABLE_AT_TIME'); },
        () => { if (alive) setRefused(false); },
      );
    }, 250);
    return () => { alive = false; window.clearTimeout(t); };
  }, [timed, c, m]);
  return { groups, refused: timed && refused };
}

export function CartPanel({ onClose }: { onClose?(): void }) {
  const c = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const ahead = useDaysAhead(ordering ?? null);
  const hours = useSetHours(c, m ?? null);
  const estimate = useMemo(() => (m && ordering && c.lines.length ? cart.estimate(m, ordering) : null), [m, ordering, c]);
  const Title = onClose ? 'h2' : 'h1';
  const f = c.fulfillment;
  const head = <header className="window-head"><Title id="cart-title" tabIndex={-1}>Your order</Title>{onClose && <CloseButton onClick={onClose} />}</header>;
  if (!c.lines.length) {
    return (
      <div className="window-in">
        {head}
        <div className="order-empty">
          <p>Nothing on the pad yet.</p>
          <MenuLink className="btn" onClick={() => onClose?.()}>See the menu</MenuLink>
        </div>
      </div>
    );
  }
  if (!m || !ordering) return <div className="window-in">{head}<p className="order-empty" role="status">Loading…</p></div>;
  const numbers = count(m).byId;
  // Today's times and those of the days ahead, for the chosen method. When "as soon as possible"
  // is not on offer (closed now, or too late today), the order needs one of these times.
  const slots = [...ordering.methods[f.method].slots, ...ahead.flatMap((d) => d.methods[f.method].slots)];
  const needsTime = !ordering.methods[f.method].asap && !f.requestedAt;
  const needsArea = f.method === 'delivery' && !f.zoneId;
  // Paused or off: the status line already says so, so the engine's refusal is said once, quietly, under the button.
  const refused = !!estimate && !estimate.ok && !ordering.accepting && estimate.error.code === ordering.refusal;
  return (
    <div className="window-in">
      {head}
      <div className="order-scroll">
        <StatusLine status={ordering} />
        <ul className="docket">
          {c.lines.map((l) => (
            <li key={l.key}>
              <span className="docket-n" aria-hidden="true">{numbers.get(l.itemId)?.n ?? ''}</span>
              <div className="docket-what">
                <h3>{l.display.name}{l.display.variantName && <span>, {l.display.variantName.toLowerCase()}</span>}</h3>
                {l.display.options.length > 0 && <p>{l.display.options.join(', ')}</p>}
                {l.instructions && <p>“{l.instructions}”</p>}
              </div>
              <p className="docket-sum fig">{money(l.display.unitEstimate * l.quantity, m.currency)}</p>
              <Stepper value={l.quantity} label="" removes={l.display.name} onLess={() => (l.quantity === 1 ? cart.remove(l.key) : cart.setQuantity(l.key, l.quantity - 1))} onMore={() => cart.setQuantity(l.key, l.quantity + 1)} />
            </li>
          ))}
        </ul>
        {hours.groups.length > 0 && (
          <p className={hours.refused ? 'problem set-hours' : 'set-hours'} role={hours.refused ? 'alert' : undefined}>
            {hours.groups.map((g) => <span key={g.id}><strong>{g.name}:</strong> {soldWhen(g)}. </span>)}
            {hours.refused && 'Schedule a time in those hours, or take it off the order.'}
          </p>
        )}
        <Fulfillment status={ordering} slots={slots} />
        {estimate && (estimate.ok
          ? <Totals q={estimate.data} label="Estimated total" />
          : !refused && <p className="problem" role="alert">{messageFor(estimate.error)}</p>)}
      </div>
      <div className="window-foot is-stacked">
        <button type="button" className="btn btn-wide checkout-btn" disabled={!estimate?.ok || needsArea || needsTime || hours.refused} onClick={() => { onClose?.(); navigate('/checkout'); }}>
          <span>Go to checkout</span>{estimate?.ok && <span className="fig">{money(estimate.data.total, estimate.data.currency)}</span>}
        </button>
        <p className="fine">{refused ? messageFor(estimate.error)
          : needsArea ? 'Choose your delivery area first.'
          : needsTime ? (slots.length ? 'Choose a time first.' : 'No times are available right now.')
          : hours.refused ? 'Something in your order is not sold at that time.'
          : 'The restaurant confirms the final price at checkout.'}</p>
      </div>
    </div>
  );
}

/** The /cart page: the same panel, at page width. */
export function CartPage() {
  const pic = useContent().image('visit.image');
  return <div className="page cart-page"><CartPanel />{pic && <Pic path={pic.path} w={pic.w} sizes="(max-width: 699px) 50vw, 20vw" className="track-tower" />}</div>;
}

function Radio({ name, checked, onChange, title, sub }: { name: string; checked: boolean; onChange(): void; title: string; sub?: string }) {
  return <label className="tick"><input type="radio" name={name} checked={checked} onChange={onChange} /><span>{title}</span>{sub && <> <span className="fig">{sub}</span></>}</label>;
}

function Fulfillment({ status, slots }: { status: OrderingStatus; slots: Slots }) {
  const { fulfillment: f } = useReadable(cart);
  const methods = (['pickup', 'delivery'] as FulfillmentMethod[]).filter((x) => status.methods[x].enabled);
  const ms = status.methods[f.method];
  const tz = status.timeZone;
  const days = useMemo(() => {
    const by = new Map<string, Slots>();
    for (const s of slots) { const d = localDate(s.at, tz); by.set(d, [...(by.get(d) ?? []), s]); }
    return by;
  }, [slots, tz]);
  const day = f.requestedAt ? localDate(f.requestedAt, tz) : [...days.keys()][0];
  const zone = ms.zones?.find((z) => z.id === f.zoneId) ?? null;
  const set = (patch: Partial<typeof f>) => cart.setFulfillment({ ...f, ...patch });
  return (
    <div className="how">
      <fieldset>
        <legend><span className="opt-name">Pickup or delivery</span></legend>
        <div className="ticks">
          {methods.map((x) => (
            <Radio key={x} name="method" checked={f.method === x} onChange={() => cart.setFulfillment({ method: x, requestedAt: null, zoneId: null, postcode: null })}
              title={x === 'pickup' ? 'Pickup' : 'Delivery'} sub={`about ${status.methods[x].prepMinutes} min`} />
          ))}
        </div>
      </fieldset>
      {f.method === 'delivery' && ms.zones && (
        <div className="pair">
          <div className="field">
            <label htmlFor="zone">Delivery area</label>
            <select id="zone" value={f.zoneId ?? ''} onChange={(e) => set({ zoneId: e.target.value || null, postcode: null })} required>
              <option value="">Choose your area</option>
              {ms.zones.map((z) => <option key={z.id} value={z.id}>{z.name}: {z.fee ? price(z.fee, status.currency) : 'free'}{z.minimum ? `, minimum ${price(z.minimum, status.currency)}` : ''}</option>)}
            </select>
          </div>
          {zone?.postcodeRequired && (
            <div className="field"><label htmlFor="zip">ZIP code</label><input id="zip" inputMode="numeric" autoComplete="postal-code" value={f.postcode ?? ''} onChange={(e) => set({ postcode: e.target.value })} required /></div>
          )}
        </div>
      )}
      <fieldset>
        <legend><span className="opt-name">When</span></legend>
        {(ms.asap || slots.length > 0) && (
          <div className="ticks">
            {ms.asap && <Radio name="when" checked={!f.requestedAt} onChange={() => set({ requestedAt: null })} title="As soon as possible" />}
            {slots.length > 0 && <Radio name="when" checked={!!f.requestedAt} onChange={() => set({ requestedAt: slots[0]!.at })} title="Schedule for later" />}
          </div>
        )}
        {!ms.asap && slots.length === 0 && (status.accepting
          ? <p className="problem">No times are available for {f.method} right now.</p>
          : <p className="fine">Times open again with online orders.</p>)}
        {f.requestedAt && (
          <div className="pair when-pick">
            <div className="field">
              <label htmlFor="day">Day</label>
              <select id="day" value={day} onChange={(e) => set({ requestedAt: days.get(e.target.value)?.[0]?.at ?? null })}>
                {[...days.keys()].map((d) => <option key={d} value={d}>{dayLabel(d, tz, status.date)}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="time">Time</label>
              <select id="time" value={f.requestedAt} onChange={(e) => set({ requestedAt: e.target.value })}>
                {(days.get(day ?? '') ?? []).map((s) => <option key={s.at} value={s.at} disabled={s.remaining === 0}>{timeIn(s.at, tz)}{s.remaining === 0 ? ' (full)' : ''}</option>)}
              </select>
            </div>
          </div>
        )}
      </fieldset>
    </div>
  );
}
