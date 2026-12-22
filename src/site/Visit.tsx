// Where and when. The address, phone, status, weekly hours and delivery areas are the engine's
// (restaurant settings); only the words around them are content.
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { phone, price } from '../lib/format';
import { menu } from '../lib/store';
import { StatusLine } from './Status';
import { MenuLink, Pic } from './ui';
import { WeekHours } from './WeekHours';

type Zone = { id: string; name: string; fee?: number | null; minimum?: number | null };
export const Areas = ({ zones, currency }: { zones: Zone[]; currency: string }) => (
  <ul className="areas">
    {zones.map((z) => <li key={z.id}><strong>{z.name}</strong><span className="fig">{z.fee ? price(z.fee, currency) : 'Free'}</span>{z.minimum ? <small>on orders from {price(z.minimum, currency)}</small> : null}</li>)}
  </ul>
);

export function Visit() {
  const c = useContent();
  const { ordering: s } = useReadable(menu);
  const a = s?.business.address;
  const zones = s?.methods.delivery.enabled ? s.methods.delivery.zones ?? [] : [];
  const pic = c.image('visit.image');
  return (
    <div className="visit">
      <header className="visit-head">
        <h1>{c.text('visit.title')}</h1>
        {a && <address>{a.line1}{a.line2 && `, ${a.line2}`}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
        {s?.business.phone && <p><a href={`tel:${s.business.phone}`} className="more">{phone(s.business.phone)}</a></p>}
        {s && <StatusLine status={s} />}
        <p><MenuLink className="btn">Order for pickup</MenuLink></p>
      </header>
      {pic && <Pic path={pic.path} w={pic.w} alt={pic.alt} eager sizes="(max-width: 699px) 60vw, 25vw" className="visit-pic" />}
      <div className="visit-week"><WeekHours headClass="sub" /></div>
      <section className="visit-shop" aria-labelledby="v-shop">
        <h2 id="v-shop">At the shop</h2>
        {c.text('visit.body').split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
        {c.text('visit.near') && <p>{c.text('visit.near')}</p>}
      </section>
      {s && (
        <section className="visit-areas" aria-labelledby="v-areas">
          <h2 id="v-areas">Delivery</h2>
          {zones.length === 0 ? <p>We are not delivering right now. Pickup is on whenever we are open.</p> : (
            <>
              <p>About {s.methods.delivery.prepMinutes} minutes.</p>
              <Areas zones={zones} currency={s.currency} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
