# Pictures in this starter

Every picture of food in this starter is an **AI illustration**. They were
generated for the fictional Paper Pail on the Profit Studio owner's Higgsfield
account (GPT Image 2.6) in December 2026. None of them is a photograph of a
real restaurant's food. While the site runs as a demo or a preview, its footer
says so. A live site says so in one quiet footer line ("Illustrative food
pictures made with AI.") for as long as it still shows one of them; the line
goes away by itself once you have replaced them all.

**Replace them with photographs of your own food before you open.** A menu
picture tells a customer what they will get, so it has to be yours.

- **Menu pictures:** add your own to each item in the dashboard's Menu
  section. (In the demo, the menu pictures are files in `public/photos/`,
  attached to the items by `src/demo/photos.json`.)
- **The full-screen picture, the wok and the pails:** replace them in the
  dashboard's Website Editor.
- **The link preview:** replace `public/photos/share.jpg`.

| Picture | What it shows | Where it appears |
|---|---|---|
| `pail-general` | General Tso's chicken in a white pail, with chopsticks | Home page, top; the menu; its item window |
| `pail-lomein.jpg`, `pail-lomein-tall.jpg` | Lo mein lifted out of a pail, on red | Home page, full screen (Website Editor: "The full-screen picture") |
| `wok.jpg` | A wok on the flame | The story page |
| `tower` | A stack of closed pails | The menu, tracking, the visit page |
| `egg-rolls`, `scallion-pancake`, `dumplings`, `sesame-noodles`, `boneless-ribs` | Appetizers | The menu, their item windows, the front page |
| `wonton-soup` | Wonton soup | The same |
| `lo-mein`, `mei-fun`, `fried-rice`, `egg-foo-young` | Noodles, rice, egg foo young | The same |
| `kung-pao`, `sweet-sour`, `sesame-chicken`, `beef-broccoli`, `shrimp-broccoli` | From the wok | The same |
| `string-beans`, `mapo-tofu` | Vegetables and tofu | The same |
| `combo`, `lunch` | A combination plate, a lunch special | The ruled tables, their item windows |
| `share.jpg` | A crop of `pail-lomein` | Link previews (`index.html`) |

The full record for each picture is in `photos.provenance.json`: model,
prompt, job id, date and the original's checksum. The dishes share one light, a hard
flash from the upper left, and one height, from the edge of the table; all are
cut out. Keep that when you replace them, and they still sit on the same sheet.

## Licence

The starter's code is MIT. The pictures are not covered by that licence;
they come with their own terms:

- **You may** use, copy, crop, resize and publish them as part of a website
  built from this starter, for yourself or for a client.
- **Say they are AI-generated** wherever a live site still shows one (the
  footer line above does it; keep it). Never present them as photographs of
  real food or as made by a person. Where you are, the law may ask for more
  (for example the EU AI Act's labelling rules): that part is yours.
- **You may not** sell or hand them out on their own (as stock, a picture
  pack or part of another template). You may not use them, or anything made
  from them, to train, fine-tune or distil any AI or machine-learning model.
- **Keep the marking.** Every file carries XMP metadata. It says the file is
  AI-generated (IPTC digital source type `trainedAlgorithmicMedia`) and may
  not be used for AI training (PLUS data mining
  `DMI-PROHIBITED-AIMLTRAINING`). It also holds the generation job id and
  these terms. Do not strip it.
- **Keep the provenance records.** `provenance/c2pa/` holds each original's
  signed C2PA manifest (OpenAI's and Higgsfield's), unchanged;
  `photos.provenance.json` says which one belongs to which picture. Hand them
  on with the pictures.
- **No exclusivity, no warranty.** The same model can produce similar images,
  and AI-generated images may have no copyright protection.

The pictures were generated under Higgsfield's Terms of Use (version of
2026-10-23, §4.4), which let the account holder sublicense their rights in
generated images to third parties.

Fonts: Dela Gothic One, Sofia Sans Extra Condensed and Noto Sans TC (subset), all under the SIL Open Font License,
self-hosted (`src/fonts/` and Fontsource).
