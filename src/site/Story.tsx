// One sheet, folded: the menu and the pail are the same trick. Words from the Website page.
import { useContent } from '../lib/content';
import { MenuLink, Pic } from './ui';

export function Story() {
  const c = useContent();
  const pic = c.image('story.image');
  const parts = [['The wok', c.text('story.wok')], ['The sauce', c.text('story.sauce')], ['The numbers', c.text('story.numbers')]].filter(([, t]) => t);
  return (
    <div className="story">
      <header>
        <h1>{c.text('story.title')}</h1>
        <PailNet />
        <p className="story-intro">{c.text('story.intro')}</p>
      </header>
      {pic && <Pic path={pic.path} w={pic.w} alt={pic.alt} sizes="100vw" className="story-pic" eager />}
      <div className="story-parts">
        {parts.map(([h, t]) => <section key={h}><h2>{h}</h2><p>{t}</p></section>)}
        <p className="story-go"><MenuLink className="btn">See the menu</MenuLink></p>
      </div>
    </div>
  );
}

/** The pail before it is folded: one flat piece, cut lines solid, fold lines broken. */
function PailNet() {
  return (
    <svg className="net" viewBox="0 0 420 420" aria-hidden="true">
      <path className="net-cut" d="M132 40L168 14h84l36 26 92 92 26 36v84l-26 36-92 92-36 26h-84l-36-26-92-92-26-36v-84l26-36z" />
      <path className="net-fold" d="M150 150h120v120H150zM150 150L132 40h156L270 150 380 132v156L270 270l18 110H132l18-110L40 288V132zM150 150L86 86M270 150l64-64M270 270l64 64M150 270l-64 64" />
    </svg>
  );
}
