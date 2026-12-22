// What the restaurant owner may change on this website from the dashboard
// (Website page). The starter owns the design; the engine owns the menu,
// prices, hours, delivery areas and ordering. Fictional business, en-US.
//
// Field ids are a contract with stored values: add new ids, never reuse or
// rename one (a removed id's value is simply ignored). Bump `version` when
// the schema changes.
import { defineSiteContent } from '@profitstudio/restaurant-engine';

const photo = (path: string, alt: string, w: number, h: number) => ({ $t: 'image' as const, path, alt, w, h });
const NAMED = 'Exactly as it is named on your menu.';
const HANT = [
  { id: 'name', kind: 'text' as const, label: 'Dish', default: '', maxLength: 80, required: true },
  { id: 'hant', kind: 'text' as const, label: 'Chinese name', default: '', maxLength: 16, required: true },
];
const HANT_HELP = 'The dish as named on your menu, and its Chinese name in Traditional characters. A dish you do not list simply has no Chinese name.';

export const PAPERPAIL_CONTENT = defineSiteContent({
  starterId: 'chinese-paperpail',
  version: 1,
  sections: [
    {
      id: 'brand',
      label: 'Name and ink',
      description: 'How the restaurant appears on every page, and the one colour everything is printed in.',
      fields: [
        { id: 'brand.name', kind: 'text', label: 'Name', help: 'Shown on every page and in the browser tab.', default: 'Paper Pail', maxLength: 24, required: true },
        { id: 'brand.line', kind: 'text', label: 'Line under the telephone number', help: 'What you cook and where, in a few words. The number itself comes from your restaurant settings.', default: 'Chinese takeout in Sunnyside, Queens', maxLength: 60, required: true },
        { id: 'brand.accent', kind: 'color', label: 'Ink', help: 'The whole menu is printed in it: type, rules and solid panels.', default: '#d3141b', contrastWith: '#fcfdfd', minContrast: 5, options: ['#d3141b', '#a5123f', '#1c3f94', '#1f5b3a'] },
      ],
    },
    {
      id: 'front',
      label: 'Front of the menu',
      description: 'The first screen: your telephone number, the keypad and one dish.',
      fields: [
        { id: 'front.dish', kind: 'text', label: 'Dish beside the keypad', help: `${NAMED} It needs a picture cut out on a transparent background.`, default: 'General Tso’s chicken', maxLength: 80, required: true },
        { id: 'front.unfold', kind: 'toggle', label: 'Unfold the menu on arrival', help: 'Once per visit, about a second. Any tap or key skips it, and it never plays for people who ask for less motion.', default: true },
      ],
    },
    {
      id: 'poster',
      label: 'The full-screen picture',
      fields: [
        { id: 'poster.dish', kind: 'text', label: 'Dish in the picture', help: `${NAMED} Leave empty to show the picture alone.`, default: 'Roast pork lo mein', maxLength: 80 },
        { id: 'poster.wide', kind: 'image', label: 'Picture on wide screens', help: 'Wide (16 by 9) on a plain dark or strong colour, the left third empty.', minWidth: 1600, aspectRatio: 16 / 9, altRequired: true, default: photo('photos/pail-lomein.jpg', 'Chopsticks lift a tall curtain of roast pork lo mein out of a white pail, steaming against solid red', 2688, 1512) },
        { id: 'poster.tall', kind: 'image', label: 'Picture on phones', help: 'Tall (9 by 16), the top quarter empty.', minWidth: 900, aspectRatio: 9 / 16, altRequired: true, default: photo('photos/pail-lomein-tall.jpg', 'Chopsticks lift a tall curtain of roast pork lo mein out of a white pail, steaming against solid red', 1440, 2560) },
      ],
    },
    {
      id: 'groups',
      label: 'Groups of the menu',
      description: 'The character that heads each group, and how the group is set. This never hides anything: a group you do not list is still printed.',
      fields: [
        {
          id: 'groups.list', kind: 'list', label: 'Groups', help: 'Write each category exactly as it is named on your menu.', itemLabel: 'Group', max: 24,
          fields: [
            { id: 'name', kind: 'text', label: 'Category', default: '', maxLength: 80, required: true },
            { id: 'hant', kind: 'text', label: 'Chinese heading', help: 'One to three Traditional characters.', default: '', maxLength: 6 },
            { id: 'look', kind: 'choice', label: 'Set as', default: 'list', options: [{ value: 'list', label: 'A numbered column' }, { value: 'table', label: 'A ruled table (combination plates, lunch)' }] },
          ],
          default: [
            { name: 'Appetizers', hant: '頭盤', look: 'list' },
            { name: 'Soup', hant: '湯', look: 'list' },
            { name: 'Lo mein & noodles', hant: '麵', look: 'list' },
            { name: 'Fried rice', hant: '飯', look: 'list' },
            { name: 'Egg foo young', hant: '蛋', look: 'list' },
            { name: 'Chicken', hant: '雞', look: 'list' },
            { name: 'Chef’s specials', hant: '招牌菜', look: 'list' },
            { name: 'Beef', hant: '牛', look: 'list' },
            { name: 'Shrimp', hant: '蝦', look: 'list' },
            { name: 'Pork', hant: '豬', look: 'list' },
            { name: 'Vegetables & tofu', hant: '素菜', look: 'list' },
            { name: 'Combination plates', hant: '套餐', look: 'table' },
            { name: 'Lunch specials', hant: '午餐', look: 'table' },
            { name: 'Sides & sodas', hant: '飲品', look: 'list' },
          ],
        },
        {
          id: 'eye.list', kind: 'list', label: 'Dishes shown big on the front page', help: 'Up to eight, each with a cut-out picture on your menu.', itemLabel: 'Dish', max: 8,
          fields: [{ id: 'name', kind: 'text', label: 'Dish', default: '', maxLength: 80, required: true }],
          default: [
            { name: 'Pork egg roll' }, { name: 'Wonton soup' }, { name: 'Cold sesame noodles' }, { name: 'Boneless spare ribs' },
            { name: 'Beef with broccoli' }, { name: 'Sesame chicken' }, { name: 'Singapore mei fun' }, { name: 'Mapo tofu' },
          ],
        },
      ],
    },
    {
      id: 'hant',
      label: 'Chinese names',
      description: 'Printed under the English names. Have someone who reads Chinese check them before you publish.',
      fields: [
        {
          id: 'hant.first', kind: 'list', label: 'Appetizers to egg foo young', help: HANT_HELP, itemLabel: 'Dish', max: 50, fields: HANT,
          default: [
            { name: 'Pork egg roll', hant: '春卷' },
            { name: 'Vegetable spring rolls', hant: '素春卷' },
            { name: 'Scallion pancake', hant: '蔥油餅' },
            { name: 'Fried pork dumplings', hant: '鍋貼' },
            { name: 'Steamed pork dumplings', hant: '蒸餃' },
            { name: 'Vegetable dumplings', hant: '素餃' },
            { name: 'Cold sesame noodles', hant: '麻醬涼麵' },
            { name: 'Fried wontons', hant: '炸雲吞' },
            { name: 'Boneless spare ribs', hant: '無骨排骨' },
            { name: 'Barbecued spare ribs', hant: '燒排骨' },
            { name: 'Fried chicken wings', hant: '炸雞翼' },
            { name: 'Shrimp toast', hant: '蝦多士' },
            { name: 'Wonton soup', hant: '雲吞湯' },
            { name: 'Egg drop soup', hant: '蛋花湯' },
            { name: 'Hot and sour soup', hant: '酸辣湯' },
            { name: 'Chicken noodle soup', hant: '雞湯麵' },
            { name: 'Vegetable and tofu soup', hant: '青菜豆腐湯' },
            { name: 'Vegetable lo mein', hant: '素菜撈麵' },
            { name: 'Roast pork lo mein', hant: '叉燒撈麵' },
            { name: 'Chicken lo mein', hant: '雞肉撈麵' },
            { name: 'Beef lo mein', hant: '牛肉撈麵' },
            { name: 'Shrimp lo mein', hant: '鮮蝦撈麵' },
            { name: 'House special lo mein', hant: '招牌撈麵' },
            { name: 'Beef chow fun', hant: '乾炒牛河' },
            { name: 'Singapore mei fun', hant: '星洲炒米粉' },
            { name: 'Vegetable fried rice', hant: '素菜炒飯' },
            { name: 'Roast pork fried rice', hant: '叉燒炒飯' },
            { name: 'Chicken fried rice', hant: '雞肉炒飯' },
            { name: 'Beef fried rice', hant: '牛肉炒飯' },
            { name: 'Shrimp fried rice', hant: '蝦仁炒飯' },
            { name: 'House special fried rice', hant: '招牌炒飯' },
            { name: 'Yangzhou fried rice', hant: '揚州炒飯' },
            { name: 'Vegetable egg foo young', hant: '素菜芙蓉蛋' },
            { name: 'Roast pork egg foo young', hant: '叉燒芙蓉蛋' },
            { name: 'Chicken egg foo young', hant: '雞肉芙蓉蛋' },
            { name: 'Shrimp egg foo young', hant: '鮮蝦芙蓉蛋' },
          ],
        },
        {
          id: 'hant.second', kind: 'list', label: 'Chicken to sides', help: HANT_HELP, itemLabel: 'Dish', max: 50, fields: HANT,
          default: [
            { name: 'Chicken with broccoli', hant: '西蘭花雞片' },
            { name: 'Chicken with mixed vegetables', hant: '雜菜雞片' },
            { name: 'Chicken with garlic sauce', hant: '魚香雞片' },
            { name: 'Chicken with cashew nuts', hant: '腰果雞丁' },
            { name: 'Kung pao chicken', hant: '宮保雞丁' },
            { name: 'Moo goo gai pan', hant: '蘑菇雞片' },
            { name: 'Curry chicken', hant: '咖喱雞' },
            { name: 'Sweet and sour chicken', hant: '甜酸雞' },
            { name: 'General Tso’s chicken', hant: '左宗棠雞' },
            { name: 'Sesame chicken', hant: '芝麻雞' },
            { name: 'Orange chicken', hant: '陳皮雞' },
            { name: 'Orange beef', hant: '陳皮牛肉' },
            { name: 'Honey walnut shrimp', hant: '核桃蝦' },
            { name: 'Salt and pepper squid', hant: '椒鹽鮮魷' },
            { name: 'Happy family', hant: '全家福' },
            { name: 'Beef with broccoli', hant: '西蘭花牛肉' },
            { name: 'Pepper steak with onion', hant: '青椒洋蔥牛肉' },
            { name: 'Mongolian beef', hant: '蒙古牛肉' },
            { name: 'Beef with garlic sauce', hant: '魚香牛肉' },
            { name: 'Hunan beef', hant: '湖南牛肉' },
            { name: 'Shrimp with broccoli', hant: '西蘭花蝦仁' },
            { name: 'Shrimp with garlic sauce', hant: '魚香蝦仁' },
            { name: 'Kung pao shrimp', hant: '宮保蝦仁' },
            { name: 'Szechuan shrimp', hant: '四川蝦仁' },
            { name: 'Roast pork with broccoli', hant: '西蘭花叉燒' },
            { name: 'Shredded pork with garlic sauce', hant: '魚香肉絲' },
            { name: 'Twice-cooked pork', hant: '回鍋肉' },
            { name: 'Moo shu pork', hant: '木須肉' },
            { name: 'Sweet and sour pork', hant: '咕嚕肉' },
            { name: 'Broccoli with garlic sauce', hant: '魚香西蘭花' },
            { name: 'Eggplant with garlic sauce', hant: '魚香茄子' },
            { name: 'Dry-sautéed string beans', hant: '乾煸四季豆' },
            { name: 'Mapo tofu', hant: '麻婆豆腐' },
            { name: 'Home-style tofu', hant: '家常豆腐' },
            { name: 'Buddha’s delight', hant: '羅漢齋' },
            { name: 'Bok choy with garlic', hant: '蒜蓉白菜' },
            { name: 'White rice', hant: '白飯' },
            { name: 'Brown rice', hant: '糙米飯' },
          ],
        },
      ],
    },
    {
      id: 'notice',
      label: 'Note on the menu',
      description: 'One line for a holiday, a change of hours or news. Switch it off when there is nothing to say.',
      visibility: 'notice.show',
      fields: [
        { id: 'notice.show', kind: 'toggle', label: 'Show the note', help: 'Turn off to hide the note without losing its words.', default: true },
        { id: 'notice.text', kind: 'text', label: 'Message', help: 'One sentence: what is new and when.', default: 'Shrimp toast is off this week.', maxLength: 110, required: true },
      ],
    },
    {
      id: 'story',
      label: 'One sheet, folded (story page)',
      description: 'The page about the kitchen.',
      fields: [
        { id: 'story.title', kind: 'text', label: 'Heading', default: 'One sheet, folded', maxLength: 40, required: true },
        { id: 'story.intro', kind: 'longText', label: 'Introduction', help: 'Two or three sentences under the heading.', maxLength: 360, default: 'The menu is one sheet of paper. So is the pail: one flat piece of board, folded at the corners so nothing leaks, with a wire through it to carry it home. We cook to fit both.' },
        { id: 'story.wok', kind: 'longText', label: 'The wok', help: 'Two or three sentences.', maxLength: 260, default: 'Each order gets its own wok. Fried rice takes about two minutes, most of it in the air.' },
        { id: 'story.sauce', kind: 'longText', label: 'The sauce', help: 'Two or three sentences.', maxLength: 260, default: 'General Tso’s is mixed here: soy, vinegar, sugar, ginger, garlic and dried chiles. The chicken goes in last, so it is still crisp when you open the lid.' },
        { id: 'story.numbers', kind: 'longText', label: 'The numbers', help: 'Two or three sentences.', maxLength: 260, default: 'Everything has a number because the telephone is loud and the kitchen is louder. “One 47, extra hot, two number 1s” is a complete sentence.' },
        { id: 'story.image', kind: 'image', label: 'Picture', help: 'Wide (3 by 2).', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true, default: photo('photos/wok.jpg', 'Roast pork fried rice flying out of a black steel wok against solid red', 2000, 1333) },
      ],
    },
    {
      id: 'visit',
      label: 'The shop (visit page)',
      description: 'Hours, the address and delivery areas come from your restaurant settings. These are the words around them.',
      fields: [
        { id: 'visit.title', kind: 'text', label: 'Heading', default: 'Pick up at the window', maxLength: 44, required: true },
        { id: 'visit.body', kind: 'longText', label: 'Text', help: 'A few sentences about the shop and pickup. Leave an empty line between paragraphs.', maxLength: 500, default: 'A counter, a bench and a window onto the kitchen. Give your number, the one on your order, and the bag comes out stapled with the menu on top.\n\nNo tables. The bench is for waiting, and the wait is short.' },
        { id: 'visit.near', kind: 'text', label: 'Getting here', help: 'Parking, transit or the nearest landmark.', default: 'Two blocks from the 7 train. Double-parking is between you and the city.', maxLength: 120 },
        { id: 'visit.image', kind: 'image', label: 'Picture', help: 'Tall, cut out on a transparent background.', minWidth: 900, aspectRatio: 1 / 2, altRequired: true, default: photo('photos/tower.png', 'Five closed white takeout pails stacked in a crooked tower, chopsticks on top', 900, 1800) },
      ],
    },
    {
      id: 'footer',
      label: 'Foot of the menu',
      advanced: true,
      fields: [
        {
          id: 'footer.links', kind: 'list', label: 'Links', help: 'Up to five: email, phone, social pages. Each needs the words people see.', itemLabel: 'Link', max: 5,
          fields: [{ id: 'link', kind: 'link', label: 'Link', default: null, allow: ['https', 'mailto', 'tel'], required: true }],
          default: [{ link: { $t: 'link', href: 'mailto:orders@paperpail.example', label: 'Email us' } }],
        },
        { id: 'footer.note', kind: 'text', label: 'Small print', help: 'A short line at the bottom of every page, like an allergy note.', default: 'Peanuts, nuts, shellfish, egg, sesame, soy and wheat share our woks and fryers. Tell us about allergies before you order.', maxLength: 150 },
      ],
    },
  ],
});
