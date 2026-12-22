import type { MenuCategory, OrderingStatus } from '@profitstudio/restaurant-engine';
import { site } from '../content/site';
import { timeIn } from '../lib/format';

/** Whether orders are taken right now and how long they take. The engine decides every fact; this only says it. */
export function statusWords(s: OrderingStatus): { tone: 'open' | 'wait' | 'off'; head: string; detail: string } {
  const tz = s.timeZone;
  const { pickup, delivery } = s.methods;
  if (s.mode === 'off') return { tone: 'off', head: 'Online ordering is off', detail: 'Call us, or order at the window.' };
  if (s.mode === 'paused') {
    return { tone: 'wait', head: 'Orders paused', detail: `${s.pauseMessage || 'Every wok is busy. Give us a moment.'}${s.pauseUntil ? ` Back around ${timeIn(s.pauseUntil, tz)}.` : ''}` };
  }
  if (!s.openNow) {
    const ahead = s.scheduling.daysAhead > 0 || s.scheduling.laterToday;
    return { tone: 'wait', head: 'Closed right now', detail: s.nextOpenAt ? `Opens ${timeIn(s.nextOpenAt, tz, true)}.${ahead ? ' You can order ahead.' : ''}` : 'We are not taking orders today.' };
  }
  const ready = [pickup.enabled && `Pickup ${pickup.prepMinutes}\u00a0min`, delivery.enabled && `delivery ${delivery.prepMinutes}\u00a0min`].filter(Boolean).join(', ');
  return { tone: 'open', head: 'Taking orders', detail: ready ? `${ready[0]!.toUpperCase()}${ready.slice(1)}.` : '' };
}
export function StatusLine({ status }: { status: OrderingStatus }) {
  const w = statusWords(status);
  return <p className={`status is-${w.tone}`} role="status"><strong>{w.head}.</strong> {w.detail}</p>;
}

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, 0, 5, h, m)).toLocaleTimeString(site.locale, { hour: 'numeric', ...(m ? { minute: '2-digit' } : {}), timeZone: 'UTC' }).replace(/[ \u202f](?=[AaPp]\.?[Mm]\.?$)/, '\u00a0');
};
/** When a group with its own hours is sold, in words, from the engine's windows; null for a group sold all day. */
export function soldWhen(c: MenuCategory): string | null {
  if (!c.windows.length) return null;
  const key = (w: { start: string; end: string }) => `${w.start}-${w.end}`;
  if (new Set(c.windows.map(key)).size > 1) return 'At set hours';
  const days = [...new Set(c.windows.map((w) => w.weekday))].sort();
  const run = days.length > 2 && days.at(-1)! - days[0]! === days.length - 1;
  const w = c.windows[0]!;
  const which = days.length === 7 ? 'Every day' : run ? `${DAY[days[0]! - 1]} to ${DAY[days.at(-1)! - 1]}` : days.map((d) => DAY[d - 1]).join(', ');
  return `${which}, ${clock(w.start)} to ${clock(w.end)}`;
}
