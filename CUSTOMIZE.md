# Making Paper Pail yours

Most of the site is changed in the restaurant's dashboard, without touching
code. A few things are set once in the files, before the first deploy.

## In the dashboard (no code)

- **Menu, prices, sizes and choices (rice, heat, sauce, protein), what is sold
  out, opening and ordering hours, lunch hours, closures, delivery areas,
  payment methods, tax, pausing orders.** The website shows them as the
  dashboard sets them.
- **The numbers** are the order of the menu: the first dish of the first
  category is 1. Move a dish in the Menu section and it, and everything after
  it, is renumbered on the page and on the keypad. If your printed menu has
  numbers people know, put the dishes in the same order.
- **Lunch:** give the category its hours in the Menu section. The website
  prints them, and the engine refuses a lunch dish for a time outside them.
  Hours belong to a category, not to one dish, and a dish has no second price
  for lunch: a lunch special is its own item.
- **Menu pictures:** add a photograph of your own to each item in the Menu
  section. The starter's own are cut-outs without a background. A PNG or WebP
  of your own, cut out, stands on the paper; a photograph with a background (a
  JPEG) is laid on it as a rectangle. An item without a picture is set in type,
  with its number and its Chinese name, which looks intended.
- **The Website page** (fields declared in `src/content/schema.ts`):
  - *Name and ink:* the name, the line under the telephone number, and the one
    colour everything is printed in (four inks, each checked on the paper).
  - *Front of the menu:* the dish beside the keypad, named exactly as on your
    menu, and whether the sheet unfolds on arrival.
  - *The full-screen picture:* one picture for wide screens, one for phones,
    and the dish it shows. Its price and button follow the menu.
  - *Groups of the menu:* the Chinese heading of each category, and whether it
    is set as a numbered column or a ruled table. Nothing is ever hidden: a
    category you do not list is a numbered column.
  - *Chinese names:* the name under each dish, in two lists. Have someone who
    reads Chinese check them before you publish.
  - *Note over the menu:* one line for news; switch it off when there is
    nothing to say.
  - *The story page, the visit page, the footer:* their words and pictures.

  Save a draft, look at it in the preview beside the fields, then publish.
  Earlier versions stay in History.

## In the files, once, before the first deploy

- **`index.html`:** the title, the description, the link-preview (Open Graph)
  tags and the `Restaurant` structured data. Search engines and link previews
  read this file as it is, before any published words arrive, so write your
  own name, street, city, phone and email here (the words should match what
  you publish on the Website page).
- **The telephone number** on the first screen comes from your restaurant's
  settings. Its digits are sized from their real widths
  (`src/lib/digits.ts`), in two rows, so another number fills the sheet too.
- **The link preview:** `public/photos/share.jpg` (1200 × 630) is a file,
  not a field.
- **The AI illustrations:** every food picture in this starter is an AI
  illustration made for the demo. Replace them with photographs of your own
  food before you open (`PHOTOS.md` lists each one, where it appears and its
  terms). Until the last one is replaced, the footer of your live site carries
  one small line saying the food pictures were made with AI.
- **The first picture** is also preloaded in `index.html`: when you change the
  dish on the front, change the file names there and keep the sizes the same
  as in `src/site/Front.tsx`.
- **The favicon:** `public/favicon.svg`.

## The look

- **Colours and type** are CSS variables at the top of `src/styles.css`. The
  ink comes from the dashboard; every tint is made from it. Numbers and
  headings are Dela Gothic One; everything that is read is Sofia Sans Extra
  Condensed. Both are self-hosted from `@fontsource`.
- **The Chinese type** is two small subsets in `src/fonts/` (Dela Gothic One
  and Noto Sans TC) that hold only the characters this menu uses. A name with
  another character still shows, in a font from the visitor's device. To add
  characters, make the subsets again from the full fonts (both free, SIL Open
  Font License) with a font subsetter, for example
  `pyftsubset NotoSansTC-Medium.ttf --text-file=names.txt --flavor=woff2`, and
  extend the `unicode-range` lists in `src/fonts/hant.css`. Dela Gothic One is
  a Japanese typeface: a few of its characters have their Japanese form.
- **The folds** are at a quarter, a half and three quarters of a wide screen,
  at the half on a tablet, and between the groups on a phone. Light falls from
  the upper left; each fold has a lit side and a shaded one.
- **The unfolding** is `src/site/Unfold.tsx`: strips of paper hinged to each
  other. The owner can switch it off.
- **Keep it usable:** text contrast of at least 4.5:1, touch targets of at
  least 44 × 44 px, a visible focus ring, no sideways scrolling from 320 px
  up, and no motion when the visitor asks for reduced motion.
- **The dashboard's colour** is the `accent` and `accentText` props in
  `src/site/Admin.tsx`. The dashboard itself stays as the engine makes it.

## The demo restaurant

`src/demo/fixture.json` is the demo's menu, settings, hours and delivery
areas: a snapshot of what the engine returns, made by
`npm run snapshot-fixture` from a local engine database. Keep it fictional:
no real people, phone numbers or addresses (555-0100 to 555-0199 numbers and
`.example` domains are reserved for fiction; `npm test` checks this).

## Do not change

- The demo and preview notices in the footer and above "Place order", the
  "Demo order" labels and the "Demo dashboard" line (translate them if you
  need to; do not remove them).
- The mode logic in `src/lib/engine.ts`.
- The hidden spam-trap field in checkout.
- The tracking link format (`/track#t=…`).
- A field id in `src/content/schema.ts` that has been published: add new
  fields instead (and raise the schema's `version`).
