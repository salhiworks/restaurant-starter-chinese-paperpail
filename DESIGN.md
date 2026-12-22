# Paper Pail — The folded menu

A Chinese takeout in Queens, New York. The subject is the takeout menu every New Yorker keeps in a
kitchen drawer: one ink, one sheet, a hundred numbered dishes, folded to fit under a door. The site
is that sheet, redrawn by a good graphic designer. Its one job: a hungry person finds the dish, by
name or by number, and orders it.

## Tokens

| Name | Hex | Where |
|---|---|---|
| Paper | `#FCFDFD` | the sheet; a hair cool, never cream |
| Ink | `#D3141B` | the only ink: type, rules, solid panels |
| Pressed ink | `#A80D14` | ink twice over: hover, small print on tints |
| Wash | `#FBE9E8` | a 9 % screen of the same ink, for the row under the finger |
| Jade | `#0B7A5B` | one job only: "added" and the live step of an order |
| Fold shade | `#C9D0D4` | the light on the paper beside a fold |

No black anywhere but inside the photographs. Body text is ink on paper (5.4:1).

- **Dela Gothic One**: the telephone number, the dish-group names, the Chinese character that heads
  each panel. Wide, fat, printed-by-the-thousand.
- **Sofia Sans Extra Condensed**: everything that is read. It is what lets a hundred dishes with
  numbers, leaders and two prices sit on a sheet at 19–21 px instead of 12.
- **Noto Sans TC** (a subset holding the menu's own characters): the Chinese names under the English.

## Layout

One sheet folded into four. The folds are real positions, at a quarter, a half and three quarters
of the width on a wide screen (at the half on a tablet; across the sheet between panels on a phone),
and the columns of type obey them. Light falls from the upper left, so each fold has a lit side and
a shaded one, and valley and mountain folds alternate.

    1440                                             390
    |Paper Pail |Menu 1-103 |Open to 11 |Your order|   Paper Pail    Open to 11
    |718            555                            |   718
    |            :           :           :         |   555
    |0147                    :      chopsticks     |   0147
    |address     | keypad    |      THE PAIL       |   [ the pail, huge ]
    |order       | 47 __ add |      47 General Tso |   47 General Tso's ... Add
    |==============================================|   ---------------- fold
    |   full screen: noodles pulled out of a pail on solid ink                 |

- **First screen**: the telephone number, two rows deep, as wide as the sheet. Under it a keypad,
  because that is what one does with a number, and the pail of General Tso's in full colour, too big
  for the space, with its own number, leader and price.
- **Navigation**: the group headings of the menu as index tabs with their number ranges. No link row.
- **Menu**: numbered columns, set like the printed sheet, dish groups never split across a fold.
  Combination plates and lunch are ruled tables.
- **Item window**: an order slip: number, dish, ruled choices, a total at the foot.
- **Tracking**: the same slip, stamped as the order moves.

## Signature

The sheet unfolds once when it arrives. It starts as a folded packet (red on the outside, as a menu is),
opens in half, then in quarters. It is drawn as narrow strips hinged to each other, so the paper bends and
settles instead of turning like a card, and each strip takes its light from its own angle. Any key, tap or
scroll ends it; with reduced motion it never starts; the page under it is complete and usable from the first frame.

## Against the neighbours

- Bronzo tears blue paper; nothing here is torn, and the paper stays white.
- Rye Counter hands out tickets with a black LED number. Here the number belongs to the dish, there is no
  queue, no perforation, no black.
- Rococo has a giant black wordmark on white. Here the giant thing is not the name but the telephone number,
  and it is a working link.

## What I threw out in the first pass

- A red header band and white cards on a tinted page: that is a restaurant template with a Chinese menu in it.
- Torn edges, coffee rings, paper grain: decoration pretending to be paper. The fold is enough.
- The pail as a background: it is an object, cut out, standing on the sheet with its own shadow.
- Lanterns, brush lettering, takeout-box icons.

## Review rounds

**Round one**, on every page at 1440, 1024, 820 and 390 px. The three weakest things:

1. The price and the dish with no picture sat on top of the telephone number on a wide screen. A dish without
   a picture now stands beside the last digits, set in its own Chinese name.
2. White words ran over the white pail in the full-screen picture on a tablet. Upright screens now have the
   words above the noodles and the prices on the pail.
3. The menu sheet had empty stretches where a column ended early. A printed menu fills them, so this one does
   too: the pails, a dish, the delivery areas, or the telephone number once more.

**Round two**, on the smallest phones, short screens, the empty and the refused states:

1. At 320 px the page was 33 px too wide, because a heading and its Chinese characters would not share a line,
   and the opening status was cut in half. Both now fit.
2. On a phone with its browser bars showing, the pail hid most of the last four digits, and the lo mein ran
   behind its own name. The dish stands lower; the picture hangs just below the words at any height.
3. The empty order was a box with one line in an empty page, and the keypad's answer touched its frame. The
   pails keep the empty order company, and the answer has room.

**Round three**, measured in Chrome and WebKit:

1. Red words crossing a fold dropped under 4.5:1 where the shade was wide. The dark of a crease is now two
   pixels; the shade beside it stays light enough to read on.
2. The last lines of the menu (sides and sodas) were 37 px tall on a tablet. Every line is at least 44 px.
3. A wide order code pushed the slip off the side of a 320 px phone. It now takes a second line.
