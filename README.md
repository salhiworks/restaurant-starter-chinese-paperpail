# Paper Pail — The folded menu

**Live demo:** https://restaurant-demo-chinese-paperpail.vercel.app (simulated orders; the dashboard is included, and changes stay in your browser).

An ordering website for a Chinese takeout, built on the Profit Studio
Restaurant & Ordering Engine. It is the menu everybody keeps in a kitchen
drawer, redrawn: one red ink on white paper, folded in four. The first screen
is the telephone number, as wide as the sheet, and a keypad under it: press 47
and General Tso's chicken is there, one more press and it is in the order. The
menu is a printed sheet of numbered lines and ruled tables, with the Chinese
names under the English ones. The item window is an order slip, and tracking
stamps it as the food moves. Menu, pickup and delivery, scheduled orders,
lunch hours, checkout, live order tracking and the restaurant's dashboard are
included.

Paper Pail is a fictional business; its pictures are AI illustrations
(`PHOTOS.md`).

```sh
npm install
npm run dev            # preview on http://127.0.0.1:5770 (simulated orders, no dashboard)
npm run build:demo     # the public demo in dist/ (demo dashboard, simulated orders)
npm run serve:demo     # serve that build locally
npm run build          # production (needs the restaurant's two public Supabase values)
npm test               # content, business data, fictional data and the three builds
```

Read `AGENTS.md` before changing anything, `CUSTOMIZE.md` for what to change
and where, `DESIGN.md` for why it looks as it does, and `RESTAURANT_ENGINE.md`
for how the three modes work.

Code: MIT. Pictures: their own terms, in `PHOTOS.md`.
