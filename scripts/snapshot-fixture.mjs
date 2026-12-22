#!/usr/bin/env node
// Builds Paper Pail's demo fixture from REAL engine output (contract C-16).
//
// It creates a throwaway database on the engine's LOCAL stack (Postgres
// template + PostgREST + Supabase Auth, all on this computer), configures the
// fictional restaurant through the engine's own owner API — exactly what an
// owner would do in the dashboard — and snapshots what the database returns:
// the admin menu, settings and configuration. It also records real quotes for
// varied carts (src/demo/parity.json) so the demo engine can be checked
// against the database (tests/demo-parity.test.mjs).
//
// Needs the engine's private workspace (the sibling restaurant-engine repo,
// with `npm run db:start` running):
//   RTE_WORKSPACE=../../../restaurant-engine npm run snapshot-fixture
// Local only; it never contacts a hosted service. Fictional business,
// reserved example domains, 555-01xx phone numbers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const workspace = path.resolve(process.env.RTE_WORKSPACE || path.join(site, '..', '..', '..', 'restaurant-engine'));
if (!fs.existsSync(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'))) {
  console.error(`The engine workspace was not found at ${workspace}. Set RTE_WORKSPACE.`);
  process.exit(1);
}
// An isolated database, state file and ports: never the engine's own preview.
const DB = 'rte_paperpail_fixture';
process.env.RTE_HARNESS_DB = DB;
process.env.RTE_HARNESS_STATE = path.join(os.tmpdir(), 'rte-paperpail-fixture.json');
process.env.RTE_HARNESS_GATEWAY_PORT = '55031';
process.env.RTE_HARNESS_POSTGREST_PORT = '55032';
process.env.RTE_HARNESS_AUTH_PORT = '55033';
const { prepareDatabase, startStack } = await import(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'));
const H = await import(path.join(workspace, 'apps', 'admin-harness', 'scripts', 'harness.mjs'));

const OWNER = { email: 'owner@paperpail.example', password: 'paperpail-owner-local-only' };
const PHOTOS = JSON.parse(fs.readFileSync(path.join(site, 'src', 'demo', 'photos.json'), 'utf8'));

await prepareDatabase(DB, { fresh: true, auth: true });
const stack = await startStack({ database: DB, auth: true, siteUrl: 'http://127.0.0.1:5770', gatewayPort: 55031, postgrestPort: 55032, authPort: 55033 });
try {
  const service = H.serviceClient();
  const created = await service.auth.admin.createUser({ email: OWNER.email, password: OWNER.password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  await H.superuser((db) => db.query("select restaurant.grant_role($1, 'owner')", [OWNER.email]));
  const owner = await H.signedIn(OWNER);
  const call = (fn, args) => H.call(owner, fn, args);

  // ---- The business -------------------------------------------------------
  await call('restaurant_admin_update_settings', {
    p_patch: {
      businessName: 'Paper Pail', phone: '+17185550147', email: 'orders@paperpail.example',
      addressLine1: '46-12 Paperbark Street', locality: 'Queens', region: 'NY', postcode: '11104', countryCode: 'US',
      currency: 'USD', locale: 'en-US', timeZone: 'America/New_York',
      pickupEnabled: true, pickupPrepMinutes: 15, deliveryEnabled: true, deliveryPrepMinutes: 35,
      acceptanceMode: 'manual', acceptanceExpiryMinutes: 10, laterTodayEnabled: true, scheduledDaysAhead: 3, slotMinutes: 15,
      // One rate on everything, for the demonstration. What is taxed, and at what rate, is the owner's to check.
      taxMode: 'exclusive', taxRatePpm: 88750, taxLabel: 'Sales tax', taxDeliveryFee: false,
    },
  });
  const P = (weekday, opens, closes) => ({ weekday, opens, closes });
  // Every day from eleven, an hour later on Friday and Saturday.
  await call('restaurant_admin_save_hours', {
    p_kind: 'opening',
    p_hours: [...[1, 2, 3, 4].map((d) => P(d, '11:00', '22:30')), P(5, '11:00', '23:30'), P(6, '11:00', '23:30'), P(7, '12:00', '22:30')],
  });
  // Online ordering around the clock, so the DEMO takes orders whenever someone
  // tries it (a demo convenience: a real restaurant sets its own ordering hours).
  await call('restaurant_admin_save_hours', { p_kind: 'ordering', p_hours: [1, 2, 3, 4, 5, 6, 7].map((d) => P(d, '00:00', '00:00')) });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Sunnyside & Woodside', fee: 199, minimum: 1500, freeOver: 4000, active: true } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Jackson Heights & Elmhurst', fee: 299, minimum: 2000, active: true, postcodes: [{ postcode: '11372' }, { postcode: '11373' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Long Island City & Astoria', fee: 399, minimum: 2500, active: true, postcodes: [{ postcode: '11101' }, { postcode: '11103' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Maspeth', fee: 499, minimum: 3500, active: false, postcodes: [{ postcode: '11378' }] } });
  await call('restaurant_admin_save_payment_methods', { p_methods: [{ code: 'cash', enabled: true, pickup: true, delivery: true }, { code: 'card_in_person', enabled: true, pickup: true, delivery: true }] });

  // ---- Option groups --------------------------------------------------------
  // What an option brings into a dish. Every dish that offers it says "may contain",
  // so a choice never adds an allergen the page did not mention.
  const FRIED_RICE = ['eggs', 'soybeans', 'gluten'];
  const BRINGS = {
    'Roast pork fried rice': FRIED_RICE,
    'Vegetable fried rice': FRIED_RICE,
    Tofu: ['soybeans'],
    Shrimp: ['crustaceans'],
    'Duck sauce': ['sulphites'],
    'Extra duck sauce': ['sulphites'],
    'Hot mustard': ['mustard'],
    'Soy sauce': ['soybeans', 'gluten'],
    'Chili oil': ['soybeans', 'sesame'],
    'Pork egg roll': ['gluten', 'eggs', 'soybeans', 'sesame'],
    'Vegetable spring roll': ['gluten', 'soybeans', 'sesame'],
    'Wonton soup': ['gluten', 'eggs', 'soybeans', 'sesame'],
    'Egg drop soup': ['eggs'],
    'Hot and sour soup': ['eggs', 'soybeans', 'gluten', 'sesame'],
  };
  const broughtBy = new Map();
  const group = async (g) => {
    const { id } = await call('restaurant_admin_save_modifier_group', { p_group: g });
    broughtBy.set(id, g.options.flatMap((x) => BRINGS[x.name] ?? []));
    return id;
  };
  const withOptions = (i) => {
    if (!i.allergens) return i;
    const stated = new Set(i.allergens.map((x) => x.code));
    const added = [...new Set((i.groupIds ?? []).flatMap((id) => broughtBy.get(id) ?? []))].filter((code) => !stated.has(code));
    // A dish is not called gluten-free or vegan when one of its own options is not.
    const off = [added.includes('gluten') && 'gluten_free', added.includes('eggs') && 'vegan'];
    return {
      ...i,
      allergens: [...i.allergens, ...added.map((code) => ({ code, level: 'may_contain' }))],
      ...(i.dietaryTags ? { dietaryTags: i.dietaryTags.filter((tag) => !off.includes(tag)) } : {}),
    };
  };
  const o = (name, priceDelta = 0, isDefault = false) => ({ name, priceDelta, isDefault });
  const rice = await group({ name: 'Rice', min: 1, max: 1, options: [o('White rice', 0, true), o('Brown rice', 100), o('Roast pork fried rice', 300), o('Vegetable fried rice', 250), o('No rice')] });
  const riceGreen = await group({ name: 'Rice with it', min: 1, max: 1, options: [o('White rice', 0, true), o('Brown rice', 100), o('Vegetable fried rice', 250), o('No rice')] });
  const heat = await group({ name: 'How hot', min: 1, max: 1, options: [o('Not hot'), o('Regular', 0, true), o('Extra hot')] });
  const madeWith = await group({ name: 'Made with', min: 1, max: 1, options: [o('Chicken', 0, true), o('Tofu'), o('Shrimp', 400)] });
  const sauce = await group({ name: 'Sauce', min: 0, max: 2, options: [o('On the side'), o('Extra sauce', 100)] });
  const bag = await group({ name: 'In the bag', description: 'Tell us, or we guess.', min: 0, max: 5, options: [o('Duck sauce'), o('Hot mustard'), o('Soy sauce'), o('Chili oil'), o('Extra duck sauce', 50)] });
  const plateRice = await group({ name: 'Rice on the plate', min: 1, max: 1, options: [o('Roast pork fried rice', 0, true), o('Vegetable fried rice'), o('White rice'), o('Brown rice', 100)] });
  const plateRoll = await group({ name: 'With', min: 1, max: 1, options: [o('Pork egg roll', 0, true), o('Vegetable spring roll'), o('Can of soda')] });
  const lunchRice = await group({ name: 'Rice at lunch', min: 1, max: 1, options: [o('White rice', 0, true), o('Brown rice', 100), o('Roast pork fried rice', 100)] });
  const lunchSoup = await group({ name: 'Soup or soda', min: 1, max: 1, options: [o('Wonton soup', 0, true), o('Egg drop soup'), o('Hot and sour soup'), o('Can of soda')] });
  const soda = await group({ name: 'Which one', min: 1, max: 1, options: [o('Cola', 0, true), o('Diet cola'), o('Ginger ale'), o('Lemon-lime'), o('Orange'), o('Seltzer')] });

  // ---- Menu -------------------------------------------------------------------
  // The website counts the dish numbers from this order (src/lib/numbers.ts): nothing here is numbered.
  const cat = async (c) => (await call('restaurant_admin_save_category', { p_category: c })).id;
  const A = (codes, may = []) => ({ allergenInfo: 'provided', allergens: [...codes.map((code) => ({ code, level: 'contains' })), ...may.map((code) => ({ code, level: 'may_contain' }))] });
  const v = (name, price) => ({ name, price });
  const pt = (a, b) => [v('Pint', a), v('Quart', b)];
  const sz = (a, b) => [v('Small', a), v('Large', b)];
  const ids = {};
  const item = async (i) => { ids[i.name] = (await call('restaurant_admin_save_item', { p_item: { allowInstructions: true, maxQuantity: 20, ...withOptions(i) } })).id; return ids[i.name]; };
  /** A run of dishes in one group: [name, description, one price or variants, allergens, extra]. */
  const run = async (categoryId, rows, common = {}) => {
    for (const [name, description, cost, codes, extra = {}] of rows) {
      await item({ categoryId, name, description, ...(Array.isArray(cost) ? { variants: cost } : { price: cost }), ...A(codes), ...common, ...extra });
    }
  };
  // Soy sauce is brewed with wheat, so soybeans always come with gluten here. BROWN is the oyster-sauce kitchen gravy.
  const SOY = ['gluten', 'soybeans'];
  const BROWN = [...SOY, 'molluscs', 'sesame'];
  const HOT = { dietaryTags: ['spicy'] };
  const VEG = { dietaryTags: ['vegetarian'] };

  const starters = await cat({ name: 'Appetizers' });
  await run(starters, [
    ['Pork egg roll', 'Roast pork and cabbage, fried until it blisters.', 275, [...SOY, 'eggs', 'sesame']],
    ['Vegetable spring rolls', 'Two, thin and crackly.', 450, [...SOY, 'sesame'], VEG],
    ['Scallion pancake', 'Cut in six, with soy and scallion to dip.', 795, [...SOY, 'sesame'], VEG],
    ['Fried pork dumplings', 'Eight, browned on one side.', 1095, [...SOY, 'sesame']],
    ['Steamed pork dumplings', 'Eight, from the same tray.', 1095, [...SOY, 'sesame']],
    ['Vegetable dumplings', 'Eight, steamed or fried: write it in the note.', 1050, [...SOY, 'sesame'], VEG],
    ['Cold sesame noodles', 'Sesame and peanut sauce, cucumber.', 895, [...SOY, 'sesame', 'peanuts'], VEG],
    ['Crab rangoon', 'Six, crab stick and cream cheese.', 895, [...SOY, 'milk', 'eggs', 'crustaceans', 'fish']],
    ['Fried wontons', 'Ten, with duck sauce.', 750, [...SOY, 'eggs', 'sesame', 'sulphites']],
    ['Boneless spare ribs', 'Sliced, sticky at the edges.', sz(1095, 1795), [...SOY, 'sesame']],
    ['Barbecued spare ribs', 'On the bone. Four, or eight.', sz(1195, 2195), [...SOY, 'sesame']],
    ['Fried chicken wings', 'Four whole wings.', 995, ['gluten', 'eggs']],
    ['Shrimp toast', 'Four, fried shrimp side down.', 850, ['gluten', 'eggs', 'crustaceans', 'sesame']],
  ], { groupIds: [bag] });

  const soups = await cat({ name: 'Soup' });
  await run(soups, [
    ['Wonton soup', 'Pork wontons, roast pork, bok choy.', pt(495, 895), [...SOY, 'eggs', 'sesame']],
    ['Egg drop soup', 'Chicken broth, ribbons of egg.', pt(395, 725), ['eggs']],
    ['Hot and sour soup', 'White pepper, vinegar, tofu, bamboo.', pt(495, 895), [...SOY, 'eggs', 'sesame'], HOT],
    ['Chicken noodle soup', 'Egg noodles, sliced chicken.', pt(495, 895), [...SOY, 'eggs']],
    ['Vegetable and tofu soup', 'Clear broth, bok choy, soft tofu.', pt(475, 850), ['soybeans'], VEG],
    ['House special soup', 'Shrimp, chicken, roast pork, wontons.', 1195, [...SOY, 'eggs', 'crustaceans', 'sesame']],
  ]);

  const noodles = await cat({ name: 'Lo mein & noodles' });
  await run(noodles, [
    ['Vegetable lo mein', 'Cabbage, carrot, mushrooms.', pt(850, 1295), [...BROWN, 'eggs']],
    ['Roast pork lo mein', 'The one in the picture.', pt(895, 1395), [...BROWN, 'eggs']],
    ['Chicken lo mein', 'Sliced white meat.', pt(895, 1395), [...BROWN, 'eggs']],
    ['Beef lo mein', 'Flank steak, scallion.', pt(950, 1495), [...BROWN, 'eggs']],
    ['Shrimp lo mein', 'Eight shrimp to the quart.', pt(995, 1595), [...BROWN, 'eggs', 'crustaceans']],
    ['House special lo mein', 'Shrimp, chicken, beef and roast pork.', pt(1050, 1650), [...BROWN, 'eggs', 'crustaceans']],
    ['Beef chow fun', 'Wide rice noodles, bean sprouts, very high heat.', 1595, BROWN],
    ['Singapore mei fun', 'Thin rice noodles, curry, shrimp, roast pork.', 1595, [...SOY, 'eggs', 'crustaceans', 'mustard'], HOT],
  ]);

  const rices = await cat({ name: 'Fried rice' });
  await run(rices, [
    ['Vegetable fried rice', 'Egg, peas, carrot, scallion.', pt(795, 1195), [...SOY, 'eggs'], VEG],
    ['Roast pork fried rice', 'Egg, peas, bean sprouts.', pt(850, 1295), [...SOY, 'eggs']],
    ['Chicken fried rice', 'Egg, peas, bean sprouts.', pt(850, 1295), [...SOY, 'eggs']],
    ['Beef fried rice', 'Egg, onion, scallion.', pt(895, 1395), [...SOY, 'eggs']],
    ['Shrimp fried rice', 'Egg, peas, scallion.', pt(950, 1495), [...SOY, 'eggs', 'crustaceans']],
    ['House special fried rice', 'Shrimp, chicken, beef and roast pork.', pt(995, 1550), [...SOY, 'eggs', 'crustaceans']],
    ['Yangzhou fried rice', 'White, not brown: shrimp, roast pork, egg.', 1595, ['eggs', 'crustaceans', ...SOY]],
  ]);

  const foo = await cat({ name: 'Egg foo young', description: 'Three patties, brown gravy, white rice.' });
  await run(foo, [
    ['Vegetable egg foo young', 'Bean sprouts, onion, mushrooms.', 1395, [...BROWN, 'eggs']],
    ['Roast pork egg foo young', 'Bean sprouts, onion, roast pork.', 1450, [...BROWN, 'eggs']],
    ['Chicken egg foo young', 'Bean sprouts, onion, chicken.', 1450, [...BROWN, 'eggs']],
    ['Shrimp egg foo young', 'Bean sprouts, onion, shrimp.', 1595, [...BROWN, 'eggs', 'crustaceans']],
  ], { groupIds: [rice, sauce] });

  const chicken = await cat({ name: 'Chicken', description: 'With white rice, unless you say otherwise.' });
  await run(chicken, [
    ['Chicken with broccoli', 'Brown sauce.', pt(995, 1595), BROWN],
    ['Chicken with mixed vegetables', 'White sauce.', pt(995, 1595), SOY],
    ['Chicken with garlic sauce', 'Wood ear, water chestnut.', pt(995, 1595), [...SOY, 'sesame'], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Chicken with cashew nuts', 'Diced, with celery.', pt(1050, 1650), [...BROWN, 'nuts', 'celery']],
    ['Kung pao chicken', 'Peanuts, celery, dried chiles.', pt(1050, 1650), [...SOY, 'peanuts', 'celery', 'sesame'], { ...HOT, groupIds: [madeWith, rice, heat, sauce] }],
    ['Moo goo gai pan', 'Mushrooms, snow peas, white sauce.', pt(995, 1595), SOY],
    ['Curry chicken', 'Onion and pepper, yellow curry.', pt(995, 1595), ['mustard', 'celery', ...SOY], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Sweet and sour chicken', 'Pineapple, pepper, the red sauce.', pt(995, 1595), ['gluten', 'eggs', 'soybeans']],
  ], { groupIds: [rice, sauce] });

  const chef = await cat({ name: 'Chef’s specials', description: 'One size. It feeds two, or one twice.' });
  await run(chef, [
    ['General Tso’s chicken', 'Crisp dark meat, dried chiles, broccoli.', 1795, [...SOY, 'eggs', 'sesame'], { ...HOT, groupIds: [madeWith, rice, heat, sauce] }],
    ['Sesame chicken', 'Sweet, sticky, no chiles.', 1795, [...SOY, 'eggs', 'sesame'], { groupIds: [madeWith, rice, sauce] }],
    ['Orange chicken', 'Dried tangerine peel, chiles.', 1795, [...SOY, 'eggs', 'sesame'], { ...HOT, groupIds: [madeWith, rice, heat, sauce] }],
    ['Orange beef', 'Crisp flank steak, tangerine peel.', 1995, [...SOY, 'eggs', 'sesame'], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Honey walnut shrimp', 'Candied walnuts, a light mayonnaise.', 2095, ['gluten', 'eggs', 'milk', 'nuts', 'crustaceans', 'mustard', 'soybeans']],
    ['Salt and pepper squid', 'Dry-fried with garlic and jalapeño.', 1995, ['gluten', 'eggs', 'molluscs'], { ...HOT, groupIds: [rice, heat] }],
    ['Happy family', 'Shrimp, scallops, chicken, beef, roast pork.', 2095, [...BROWN, 'crustaceans']],
    ['Triple delight', 'Shrimp, chicken and beef in brown sauce.', 1895, [...BROWN, 'crustaceans']],
    ['Lake Tung Ting shrimp', 'Jumbo shrimp, egg-white sauce.', 1995, ['eggs', 'crustaceans', ...SOY]],
  ], { groupIds: [rice, sauce] });

  const beef = await cat({ name: 'Beef', description: 'Flank steak, sliced across the grain.' });
  await run(beef, [
    ['Beef with broccoli', 'Brown sauce, plenty of it.', pt(1095, 1750), BROWN],
    ['Pepper steak with onion', 'Green pepper, black pepper.', pt(1095, 1750), BROWN],
    ['Mongolian beef', 'Scallions, crisp noodles under it.', 1850, [...BROWN, 'eggs'], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Beef with garlic sauce', 'Wood ear, water chestnut.', pt(1095, 1750), [...SOY, 'sesame'], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Hunan beef', 'Broccoli, snow peas, black beans.', pt(1095, 1750), BROWN, { ...HOT, groupIds: [rice, heat, sauce] }],
  ], { groupIds: [rice, sauce] });

  const shrimp = await cat({ name: 'Shrimp' });
  await run(shrimp, [
    ['Shrimp with broccoli', 'White garlic sauce.', pt(1150, 1850), ['crustaceans', ...SOY]],
    ['Shrimp with lobster sauce', 'Egg and minced pork. There is no lobster in it.', pt(1150, 1850), ['crustaceans', 'eggs', ...SOY]],
    ['Shrimp with garlic sauce', 'Wood ear, water chestnut.', pt(1150, 1850), ['crustaceans', 'sesame', ...SOY], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Kung pao shrimp', 'Peanuts, celery, dried chiles.', pt(1150, 1850), ['crustaceans', 'peanuts', 'celery', 'sesame', ...SOY], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Szechuan shrimp', 'Chili bean sauce, pepper, onion.', pt(1150, 1850), ['crustaceans', 'sesame', ...SOY], { ...HOT, groupIds: [rice, heat, sauce] }],
  ], { groupIds: [rice, sauce] });

  const pork = await cat({ name: 'Pork' });
  await run(pork, [
    ['Roast pork with broccoli', 'Brown sauce.', pt(995, 1595), BROWN],
    ['Shredded pork with garlic sauce', 'Wood ear, bamboo.', pt(995, 1595), ['sesame', ...SOY], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Twice-cooked pork', 'Pork belly, cabbage, chili bean sauce.', pt(1050, 1650), ['sesame', ...SOY], { ...HOT, groupIds: [rice, heat, sauce] }],
    ['Moo shu pork', 'Four pancakes and hoisin.', 1650, [...SOY, 'eggs', 'sesame'], { groupIds: [rice] }],
    ['Sweet and sour pork', 'Pineapple, pepper, the red sauce.', pt(995, 1595), ['gluten', 'eggs', 'soybeans']],
  ], { groupIds: [rice, sauce] });

  const greens = await cat({ name: 'Vegetables & tofu' });
  await run(greens, [
    ['Broccoli with garlic sauce', 'Hot, a little sweet.', pt(850, 1395), [...SOY, 'sesame'], { dietaryTags: ['vegetarian', 'spicy'], groupIds: [riceGreen, heat, sauce] }],
    ['Eggplant with garlic sauce', 'Fried first, so it is silk inside.', pt(895, 1450), [...SOY, 'sesame'], { dietaryTags: ['vegetarian', 'spicy'], groupIds: [riceGreen, heat, sauce] }],
    ['Dry-sautéed string beans', 'Blistered, garlic, dried chiles.', 1495, SOY, { dietaryTags: ['vegetarian', 'spicy'], groupIds: [riceGreen, heat] }],
    ['Mapo tofu', 'Minced pork, chili bean sauce.', 1495, [...SOY, 'sesame'], { ...HOT, groupIds: [riceGreen, heat] }],
    ['Home-style tofu', 'Fried tofu, mushrooms, snow peas.', pt(895, 1450), [...SOY, 'sesame'], VEG],
    ['Buddha’s delight', 'Everything green, tofu, glass noodles.', pt(895, 1450), [...SOY, 'sesame'], VEG],
    ['Bok choy with garlic', 'Plain, quick, bright.', pt(850, 1395), [], VEG],
  ], { groupIds: [riceGreen, sauce] });

  const plates = await cat({ name: 'Combination plates', description: 'With roast pork fried rice and an egg roll.' });
  await run(plates, [
    ['General Tso’s chicken plate', '', 1550, [...SOY, 'eggs', 'sesame'], HOT],
    ['Sesame chicken plate', '', 1550, [...SOY, 'eggs', 'sesame']],
    ['Sweet and sour chicken plate', '', 1395, ['gluten', 'eggs', 'soybeans', 'sesame']],
    ['Chicken with broccoli plate', '', 1450, [...BROWN, 'eggs']],
    ['Chicken wing plate', '', 1395, [...SOY, 'eggs', 'sesame']],
    ['Boneless spare rib plate', '', 1550, [...SOY, 'eggs', 'sesame']],
    ['Beef with broccoli plate', '', 1550, [...BROWN, 'eggs']],
    ['Pepper steak plate', '', 1550, [...BROWN, 'eggs']],
    ['Roast pork lo mein plate', '', 1395, [...BROWN, 'eggs']],
    ['Shrimp with garlic sauce plate', '', 1595, [...SOY, 'eggs', 'sesame', 'crustaceans'], HOT],
  ], { groupIds: [plateRice, plateRoll, bag] });

  // Sold in its own hours: the engine refuses it at any other ready time, and the website says when it comes back.
  const lunch = await cat({
    name: 'Lunch specials', description: 'With rice, and soup or a soda.',
    windows: [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start: '11:00', end: '15:30' })),
  });
  await run(lunch, [
    ['Chicken with broccoli lunch', '', 1095, BROWN],
    ['General Tso’s chicken lunch', '', 1195, [...SOY, 'eggs', 'sesame'], HOT],
    ['Sesame chicken lunch', '', 1195, [...SOY, 'eggs', 'sesame']],
    ['Kung pao chicken lunch', '', 1095, [...SOY, 'peanuts', 'celery', 'sesame'], HOT],
    ['Pepper steak lunch', '', 1150, BROWN],
    ['Shrimp with lobster sauce lunch', '', 1195, ['crustaceans', 'eggs', ...SOY]],
    ['Mapo tofu lunch', '', 1050, [...SOY, 'sesame'], HOT],
    ['Buddha’s delight lunch', '', 1050, [...SOY, 'sesame'], VEG],
  ], { groupIds: [lunchRice, lunchSoup] });

  const sides = await cat({ name: 'Sides & sodas' });
  await run(sides, [
    ['White rice', '', pt(250, 395), []],
    ['Brown rice', '', pt(300, 475), []],
    ['Crispy noodles', '', 150, ['gluten']],
    ['Duck sauce, half pint', '', 250, ['sulphites']],
    ['Can of soda', '', 200, [], { groupIds: [soda] }],
    ['Iced tea with lemon', '', 325, []],
    ['Bottled water', '', 175, []],
  ], { dietaryTags: ['vegan'] });

  // Today: the shrimp toast and the quart of hot and sour are gone (the engine marks them; the site only shows it).
  const adminMenu = await call('restaurant_admin_get_menu');
  const all = () => adminMenu.categories.flatMap((c) => c.items);
  const quart = all().find((i) => i.id === ids['Hot and sour soup']).variants.find((x) => x.name === 'Quart');
  // Sold out "until I turn it back on", so the demo's examples never expire (a dated "available again"
  // time would quietly end them). Real restaurants choose their own; production behaviour is unchanged.
  await call('restaurant_admin_set_sold_out', { p_kind: 'variant', p_id: quart.id, p_until: 'indefinitely' });
  await call('restaurant_admin_set_sold_out', { p_kind: 'item', p_id: ids['Shrimp toast'], p_until: 'indefinitely' });
  // The engine opens online ordering only after one test order went through the kitchen.
  const can = all().find((i) => i.id === ids['Can of soda']);
  const sodaGroup = adminMenu.modifierGroups.find((g) => g.id === soda);
  const tcart = { fulfillment: { method: 'pickup' }, lines: [{ itemId: can.id, quantity: 1, options: [sodaGroup.options[0].id] }] };
  const tq = await call('restaurant_admin_quote_test_order', { p_cart: tcart });
  const tr = await call('restaurant_admin_place_test_order', {
    p_request: { idempotencyKey: crypto.randomBytes(32).toString('base64url'), cart: tcart, quoteFingerprint: tq.fingerprint, customer: { name: 'Test order', phone: '+17185550100', email: OWNER.email }, paymentMethod: 'cash' },
  });
  const tid = await H.idOf(owner, tr.code);
  for (const to of ['accepted', 'preparing', 'ready', 'completed']) await H.transition(owner, tid, to);
  await call('restaurant_admin_open_ordering');

  // ---- Snapshot -------------------------------------------------------------
  const menu = await call('restaurant_admin_get_menu');
  const settings = await call('restaurant_admin_get_settings');
  const configuration = await call('restaurant_admin_get_configuration');
  // Photos are the starter's own files (public/photos), listed by item name in src/demo/photos.json.
  const missingPhotos = [];
  for (const c of menu.categories) for (const i of c.items) {
    const file = PHOTOS.items[i.name];
    if (file) {
      if (!fs.existsSync(path.join(site, 'public', file))) missingPhotos.push(file);
      i.image = file;
    }
  }
  const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
  const fixture = {
    format: 'restaurant-engine-demo-fixture@1',
    source: 'Snapshot of restaurant_admin_get_menu / _get_settings / _get_configuration from a local engine database configured by scripts/snapshot-fixture.mjs (fictional data).',
    menu: { ...menu, revision: 1 },
    settings: pick(settings, ['businessName', 'phone', 'email', 'addressLine1', 'addressLine2', 'locality', 'region', 'postcode', 'countryCode',
      'currency', 'locale', 'timeZone', 'taxMode', 'taxRatePpm', 'taxLabel', 'taxDeliveryFee', 'acceptanceMode', 'acceptanceExpiryMinutes',
      'emailRequired', 'pickupEnabled', 'pickupPrepMinutes', 'pickupMinimum', 'deliveryEnabled', 'deliveryPrepMinutes', 'laterTodayEnabled',
      'scheduledDaysAhead', 'slotMinutes', 'slotCapacity', 'maxLines', 'maxQuantityPerLine', 'maxItemsPerOrder', 'maxOpenOrdersPerPhone',
      'ordersPerHourCap', 'retentionDays', 'trackingAccessDays']),
    configuration: { hours: configuration.hours, closures: [], deliveryZones: configuration.deliveryZones, paymentMethods: configuration.paymentMethods },
  };

  // ---- Parity evidence: the public menu and real quotes for varied carts ----
  const visitor = H.client();
  const publicMenu = await H.call(visitor, 'restaurant_get_menu');
  const status = await H.call(visitor, 'restaurant_get_ordering_status');
  // Lunch is left out: its hours would make the recorded answers depend on when this script ran.
  const orderable = publicMenu.categories.filter((c) => !c.windows?.length).flatMap((c) => c.items).filter((i) => i.available && (i.variants.length ? i.variants.some((x) => x.available) : i.price !== null));
  let seed = 47;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const zones = status.methods.delivery.zones ?? [];
  const carts = [];
  for (let n = 0; n < 60; n++) {
    const lines = [];
    for (let k = 0, count = 1 + Math.floor(rand() * 4); k < count; k++) {
      const it = choice(orderable);
      const line = { itemId: it.id, quantity: 1 + Math.floor(rand() * 3) };
      if (it.variants.length) line.variantId = choice(it.variants.filter((x) => x.available)).id;
      const options = [];
      for (const g of it.modifierGroups) {
        const avail = g.options.filter((x) => x.available);
        const want = Math.max(g.min, Math.floor(rand() * 3));
        for (const op of avail.slice(0, Math.min(want, g.max ?? want, avail.length))) options.push(op.id);
      }
      if (options.length) line.options = options;
      lines.push(line);
    }
    const zone = choice(zones);
    carts.push({ fulfillment: n % 3 === 0 && zone ? { method: 'delivery', zoneId: zone.id, ...(zone.postcodeRequired ? { postcode: zone.name.startsWith('Jackson') ? '11372' : '11101' } : {}) } : { method: 'pickup' }, lines });
  }
  const sized = orderable.find((i) => i.variants.length);
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: sized.id, quantity: 1 }] }); // a missing size: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Shrimp toast'], quantity: 1 }] }); // sold out: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [] });
  const quotes = [];
  for (const cart of carts) {
    const { data } = await visitor.rpc('restaurant_quote', { p_cart: cart });
    quotes.push({ cart, answer: data });
  }

  fs.writeFileSync(path.join(site, 'src', 'demo', 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`);
  fs.writeFileSync(path.join(site, 'src', 'demo', 'parity.json'), `${JSON.stringify({ publicMenu, quotes }, null, 2)}\n`);
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`Wrote src/demo/fixture.json: ${menu.categories.length} categories, ${items} items, ${menu.modifierGroups.length} option groups, ${configuration.deliveryZones.length} delivery areas.`);
  console.log(`Wrote src/demo/parity.json: ${quotes.length} real quotes (${quotes.filter((q) => q.answer.ok).length} priced, ${quotes.filter((q) => !q.answer.ok).length} refused).`);
  if (missingPhotos.length) console.log(`Photos listed but not in public/: ${missingPhotos.join(', ')}`);
} finally {
  await stack.stop();
  await H.superuser(async () => {}).catch(() => {});
}
process.exit(0);
