// After the order: the kitchen's slip. Every step stamps it, the last one hardest. The engine decides
// every status; the page only inks it.
import { useEffect, useState } from 'react';
import { readTrackingToken, trackingPath, type OrderStatus, type TrackedOrder } from '@profitstudio/restaurant-engine';
import { useReadable, useTracking } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { client, demo, isSimulated } from '../lib/engine';
import { money, phone, timeIn } from '../lib/format';
import { byName, count } from '../lib/numbers';
import { Link, onNavigate } from '../lib/router';
import { menu, myOrders } from '../lib/store';
import { SlipLines } from './Checkout';
import { MenuLink, Pic } from './ui';

const SAY: Record<OrderStatus, string> = {
  received: 'Order received', accepted: 'Accepted', preparing: 'In the wok', ready: 'Ready', out_for_delivery: 'On its way', completed: 'Enjoy it',
  rejected: 'Not accepted', cancelled: 'Cancelled', expired: 'Not accepted', no_show: 'Not picked up',
};
const STATUS: Record<OrderStatus, string> = {
  received: 'Waiting for the restaurant to accept', accepted: 'Accepted', preparing: 'Being prepared', ready: 'Ready', out_for_delivery: 'Out for delivery', completed: 'Completed',
  rejected: 'Not accepted', cancelled: 'Cancelled', expired: 'Not accepted in time', no_show: 'Not picked up',
};
const REASON: Record<string, string> = {
  sold_out: 'Something you ordered sold out.', closing: 'We are closing.', too_busy: 'The kitchen is too busy right now.',
  outside_area: 'The address is outside the delivery area.', customer_request: 'Cancelled at your request.', test: 'This was a test order.', other: '',
};
const BAD: OrderStatus[] = ['rejected', 'cancelled', 'expired', 'no_show'];
const STEPS: Record<'pickup' | 'delivery', OrderStatus[]> = {
  pickup: ['received', 'accepted', 'preparing', 'ready', 'completed'],
  delivery: ['received', 'accepted', 'preparing', 'out_for_delivery', 'completed'],
};
const stepOf = (o: TrackedOrder) => (BAD.includes(o.status) ? -1 : STEPS[o.method].indexOf(o.status));
const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
/** Times read as the restaurant's clock, as they did at checkout; the device's until the restaurant is known. */
function useTz() { const { ordering, menu: m } = useReadable(menu); return ordering?.timeZone ?? m?.timeZone ?? deviceTz; }
function useToken() {
  const [token, set] = useState(() => readTrackingToken(location.hash));
  // The website's own links change the address without a hashchange: listen to both.
  useEffect(() => { const on = () => set(readTrackingToken(location.hash)); const off = onNavigate(on); window.addEventListener('hashchange', on); return () => { off(); window.removeEventListener('hashchange', on); }; }, []);
  return token;
}
/** Follows the order; in a demo, refreshes as soon as the dashboard (this tab or another) changes it. */
function useOrder(token: string | null) {
  const t = useTracking(client, token, { pollMs: isSimulated ? 4000 : 15000 });
  useEffect(() => demo?.subscribe(() => void t.tracker?.refresh()), [t.tracker]);
  return t;
}

export const OrderPlaced = () => <Following placed />;
export const Track = () => <Following />;

function Following({ placed = false }: { placed?: boolean }) {
  const token = useToken();
  const t = useOrder(token);
  const tz = useTz();
  const o = t.order;
  if (!token) return <NoToken />;
  if (!o) {
    return (
      <div className="page">
        <h1 className="page-title">{placed ? 'Order placed' : 'Your order'}</h1>
        {t.status === 'loading' && <p role="status" className="lede">Loading your order…</p>}
        {t.status === 'not_found' && <p role="alert" className="problem">We could not find this order. Check that you opened the whole link from your confirmation.</p>}
      </div>
    );
  }
  const bad = BAD.includes(o.status);
  const open = !bad && o.status !== 'completed';
  return (
    <div className="track">
      <div className="track-side">
        <h1>{placed && o.status === 'received' ? 'Order placed' : SAY[o.status]}</h1>
        <p className="track-now" role="status" aria-live="polite">
          <strong>{STATUS[o.status]}</strong>{bad && o.reason && REASON[o.reason] ? `. ${REASON[o.reason]}` : '.'}
          {open && <> {!o.asap ? 'Scheduled for' : o.method === 'pickup' ? 'Ready around' : 'With you around'} <span className="fig">{timeIn(o.estimatedReadyAt, tz, !o.asap)}</span>.</>}
          {placed && o.status === 'received' && o.acceptanceDeadline && <> {o.business.name} confirms by <span className="fig">{timeIn(o.acceptanceDeadline, tz)}</span>.</>}
        </p>
        {placed && (
          <>
            <p className="fine">Keep this page’s link to follow your order. Anyone with the link can see it.</p>
            <p className="row-btns">
              <Link to={trackingPath(token, '/track')} className="btn">Track this order</Link>
              {__RESTAURANT_MODE__ === 'demo' && <Link to="/admin#/orders" className="btn btn-line">View demo dashboard</Link>}
            </p>
          </>
        )}
        {__RESTAURANT_MODE__ !== 'production' && <p className="demo-says" role="note">Demo order: no restaurant receives this.{placed && ' It lives in this browser only.'}</p>}
        {__RESTAURANT_MODE__ === 'demo' && !placed && open && <p><Link to="/admin#/orders" className="more">Move this order along in the demo dashboard</Link></p>}
        {t.error && <p className="fine" role="status">Could not refresh just now; showing the last update.</p>}
        {o.business.phone && <p className="fine">Questions? Call <a href={`tel:${o.business.phone}`}>{phone(o.business.phone)}</a>.</p>}
      </div>
      <Docket o={o} tz={tz} bad={bad} />
    </div>
  );
}

/** The slip itself: its number, the stamps, the lines, the sum. */
function Docket({ o, tz, bad }: { o: TrackedOrder; tz: string; bad: boolean }) {
  const { menu: m } = useReadable(menu);
  const numbers = m ? count(m) : null;
  const at = new Map(o.timeline.map((e) => [e.status, e.at]));
  return (
    <section className="track-slip" aria-labelledby="slip-h">
      <h2 id="slip-h" className="track-code">Order <strong className="fig">{o.code}</strong></h2>
      {bad ? <p className="stamp is-bad"><span>{STATUS[o.status]}</span></p> : (
        <ol className="steps">
          {STEPS[o.method].map((s) => {
            const now = s === o.status; const done = !now && at.has(s);
            return (
              <li key={s} className={now ? 'current' : done ? 'done' : undefined} aria-current={now ? 'step' : undefined}>
                <span className="step-name">{s === 'received' ? 'Received' : STATUS[s]}</span>
                {(now || done) && <span className="stamp" key={now ? 'now' : 'done'}><span className="fig">{timeIn(at.get(s) ?? o.estimatedReadyAt, tz)}</span></span>}
              </li>
            );
          })}
        </ol>
      )}
      <SlipLines lines={o.lines.map((l) => ({ n: l.quantity, no: numbers ? byName(numbers, l.name)?.n : undefined, name: l.name, more: [l.variantName, ...l.options.map((x) => x.name)], sum: money(l.lineTotal, o.currency) }))} />
      <dl className="totals"><div className="grand"><dt>Total</dt><dd>{money(o.total, o.currency)}</dd></div></dl>
      <p className="fine">{o.method === 'pickup' ? 'Pickup' : `Delivery${o.deliveryArea ? ` to ${o.deliveryArea}` : ''}`}, pay {o.payment.method === 'cash' ? 'cash' : 'by card'} in person.</p>
    </section>
  );
}

function NoToken() {
  const mine = myOrders();
  const pic = useContent().image('visit.image');
  return (
    <div className="track is-empty">
      <div className="track-side">
        <h1>Track an order</h1>
        <p className="track-now">Open the link from your order confirmation and its slip shows here, stamped as the kitchen works through it.</p>
        {mine.length > 0 && (
          <section aria-labelledby="mine">
            <h2 id="mine">Orders from this browser</h2>
            <ul className="mine">{mine.map((o) => <li key={o.code}><Link to={trackingPath(o.token, '/track')} className="more">Order <span className="fig">{o.code}</span></Link></li>)}</ul>
          </section>
        )}
        <p><MenuLink className="btn">See the menu</MenuLink></p>
      </div>
      {pic && <Pic path={pic.path} w={pic.w} sizes="(max-width: 699px) 50vw, 25vw" className="track-tower" />}
    </div>
  );
}
