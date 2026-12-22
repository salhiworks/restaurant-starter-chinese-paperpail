import { useEffect } from 'react';
import { ContentProvider, useContent } from './lib/content';
import { demo } from './lib/engine';
import { usePath } from './lib/router';
import { menu } from './lib/store';
import { Admin } from './site/Admin';
import { CartPage } from './site/Cart';
import { Checkout } from './site/Checkout';
import { Home } from './site/Home';
import { Layout } from './site/Layout';
import { MenuPage } from './site/MenuPage';
import { Story } from './site/Story';
import { OrderPlaced, Track } from './site/Track';
import { MenuLink } from './site/ui';
import { Visit } from './site/Visit';

const TITLES: Record<string, string> = { '/': '', '/menu': 'Menu', '/one-sheet': 'One sheet, folded', '/visit': 'The shop and hours', '/cart': 'Your order', '/checkout': 'Checkout', '/order-placed': 'Order placed', '/track': 'Track your order', '/admin': 'Dashboard' };

function Title({ path }: { path: string }) {
  const name = useContent().text('brand.name');
  useEffect(() => {
    const t = TITLES[path];
    if (t === '') return; // the home page keeps index.html's title (the defaults carry the SEO)
    document.title = `${t ?? 'Not found'} · ${name}`;
  }, [path, name]);
  return null;
}

export function App() {
  const path = usePath().replace(/\/+$/, '') || '/';
  // The menu and ordering status stay fresh: on every page change and, in the demo, whenever the dashboard edits them.
  useEffect(() => { void menu.load(); }, [path]);
  useEffect(() => demo?.subscribe(() => void menu.load()), []);
  if (path === '/admin') return <Admin />;
  const page = (() => {
    switch (path) {
      case '/': return <Home />;
      case '/menu': return <MenuPage />;
      case '/one-sheet': return <Story />;
      case '/visit': return <Visit />;
      case '/cart': return <CartPage />;
      case '/checkout': return <Checkout />;
      case '/order-placed': return <OrderPlaced />;
      case '/track': return <Track />;
      default: return (
        <div className="page">
          <h1 className="page-title">No such number</h1>
          <p className="lede">There is no page at this address. Dinner is on the menu.</p>
          <p><MenuLink className="btn">See the menu</MenuLink></p>
        </div>
      );
    }
  })();
  return <ContentProvider><Title path={path} /><Layout>{page}</Layout></ContentProvider>;
}
