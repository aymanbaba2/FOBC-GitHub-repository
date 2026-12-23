# The FOBC logo

The club adopted this logo on December 23, 2026. It replaces the old BC artwork everywhere.

![The logo, the three finalists, and the logo in use](sheet.png)

## The idea

Four letters share one square: a tall F, with O, B and C stacked beside it. They are the posts' own
letters, doing what every name in the portfolio map does: stretching to fill their share.

It won because all four letters hold at 32 px, and because nothing in it comes from Boston College's
logos. The other two finalists fell short: one ended in a block "BC" standing alone, the other looked
like a coin. All fourteen sketches are in [`ideas/`](ideas/ideas.png).

## Which file

| Where | File |
| --- | --- |
| Instagram, X, any profile picture | `instagram.png`, `x.png` (the same picture; both apps cut it to a circle) |
| Telegram, the members' group | `telegram-members.png`, the same picture at 2048 px |
| Telegram, the Executive Board's group | `telegram-eboard.png`, the colors reversed, so the two chats are easy to tell apart |
| Website header and footer | `svg/fobc-symbol-on-light.svg`, with the full name beside it (the website's `logo.svg`) |
| Browser tab, phone home screen | `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` |
| Slides and documents | `png/fobc-horizontal-on-light.png` or `png/fobc-horizontal-on-dark.png` |
| Print, or anything large | the same names in `svg/`; `stacked` is for narrow spaces |
| One-color printing, photocopies | the `black` or `white` files in `svg/` |
| Posts, flyers, slides from this kit | Nothing to do. The kit adds it |

**Colors.** `on-light` is for paper and white, `on-dark` for maroon and night, and `on-gold` for gold.

**Clear space.** Keep other things at least as far away as the F's stem is thick: 3 of the logo's 16
squares. The files themselves have no margin.

**Smallest size.** Symbol: 24 px, or 5 mm in print. Below that, use the favicon, which is redrawn for
tiny sizes. Horizontal: 130 px, or 27 mm wide. Stacked: 80 px, or 20 mm wide. On screens the symbol is
sharpest at 32, 48, 64 and other multiples of 16.

**By hand.** Copy it from the grid at the top of `sheet.png`: 16 squares by 16. The F is 6 wide, its
stem 3. O, B and C are 9 wide, and 4, 5 and 5 tall, one square apart.

## Please don't

- Redraw, stretch, tilt, outline or recolor it, or add a shadow or gradient.
- Put it on a photo.
- Set the name beside it in another typeface. Use the horizontal or stacked file.
- Join it to the BC eagle, seal or athletics letters.
- Treat any other block-letter word as a logo. "FOBC" in one row is a headline; at 32 px it breaks up.

## Still to do

**Nobody has done a trademark search.** From memory, the logo it could most easily be mistaken for is
**Flipboard**: a white F built from squares, on red. Ours has four letters and a different outline,
but at 16 px both are an F on a red tile. Facebook, Framer, Foursquare and Fendi also use an F, drawn
differently.

The name still says "Boston College", so ask the Office of Student Involvement before printing
merchandise.

## Going back

**Daily posts.** On the morning page, under Settings, pick *The old BC artwork*. Today's posts are drawn
again with it, and so is everything after them.

**Everything else.** The kit takes its logo from one line in [`../templates/logo.mjs`](../templates/logo.mjs). Change
`'fobc'` to `'bc'` there and draw everything again: the examples, flyer, slides and covers get the old
artwork back.

    node logo/build.mjs      redraws every logo file here
    node logo/sheet.mjs      redraws sheet.png and ideas/ideas.png
