# Templates

For whoever runs or changes the program that draws the posts. Officers want
[`../BRAND.md`](../BRAND.md). The shape of the data is in [`../../CONTRACT.md`](../../CONTRACT.md).

    import { render, TEMPLATES, FORMATS } from './index.mjs';
    const html = render(data, { format: 'feed', page: 1, base });

`render` returns one complete HTML document, exactly the size of the format. `base` is the address of
the `design` folder, where the fonts and the old logo are. The modules need nothing installed, run in
Node and in a browser, and draw the same data the same way every time.

**Check every picture before anyone posts it.** `render` does not know whether the words fit;
[`../lib/check.mjs`](../lib/check.mjs) does. `../render.mjs` and the morning program both run it, so
anything else that draws these posts should too.

**The logo is one line in [`logo.mjs`](logo.mjs).** `'fobc'` is the club's logo, `'bc'` the old artwork,
kept only in case the club goes back to it.

## Files

| File | What it holds |
| --- | --- |
| `index.mjs` | The way in: post types, formats, page counts |
| `event.mjs` | Event, reminder, schedule change |
| `book.mjs` | The book, one position, week in the book |
| `club.mjs` | Recap, explainer, people, recruit, notice |
| `frame.mjs` | The grid of each format, the header line, the paper strip |
| `page.mjs` | Colors, text, block letters, logo, photos, fonts |
| `block.mjs` | FOBC Block, the stretching alphabet |
| `treemap.mjs`, `qr.mjs` | The portfolio map, and the code on the flyer |
| `text.mjs`, `metrics.mjs` | Fit and break text by measured letter widths. `../tools/measure-fonts.mjs` makes `metrics.mjs`; run it again if a font changes |

## What the drawings do with the data

- **Figures** are printed exactly as `text` gives them. The template only adds "in ETH".
- **Positions** are drawn in the order they arrive: largest share first in `portfolio`, best week first
  in `movers`.
- **A tiny holding** is drawn larger than its share, so its name can be read: at least 1.6% of the map, 2.4%
  when names are cramped, and up to 4.6% when one would not fit at all. The third feed page prints the
  exact shares.
- **No `sinceEntry`:** an empty frame in the map, and "No figure yet" in the key. **No `week`:** left out
  of Week in the book.
- **Dollar values:** `nav.usd` and `start.usd` are printed together, or neither is.
- **`rank`** appears only on the second feed page.
- **The X version of The book** leaves out the 30-day figure when the key needs a third line (a position with
  no cost, for example), so the return stays the largest thing beside the map.
- **`photo`** is a path from `base`, or a full address. It is turned black and white.
- **A letter FOBC Block doesn't have** (é, &) puts that name or word in the serif.
