# FOBC v5: the design

The club adopted this design and its logo on December 23, 2026.

![The whole kit on one sheet](overview.png)

## The idea

The words are the chart. Sentences take the room they need; dates, figures and tickers are set in our
own stretching letters and fill the rest, so every post is exactly full and every shape says something.

**Why it won.** Three ideas were drawn as the same two posts, in [`directions/`](directions/README.md).
In the banknote direction the plus and minus signs disappeared at phone size, so a loss could pass for a
gain. The marked-up page dissolved into Instagram's white and stayed close to version 4. This one stops
a thumb, is recognizable without the logo, and still looks like the website's club.

## What is here

| | |
| --- | --- |
| [`BRAND.md`](BRAND.md) | The system, for officers |
| [`logo/`](logo/README.md) | The logo and the profile pictures, all on one sheet: [`logo/sheet.png`](logo/sheet.png) |
| [`templates/`](templates/README.md) | The code that draws all 11 kinds of post |
| `renders/` | Every example post in every format: 51 pictures |
| `elements/` | Headers for X and LinkedIn, the website's link preview, highlight covers, campus flyer, first and last slide |
| [`../posts/`](../posts/) | Posts made by hand for one occasion, each with its captions |
| `directions/` | The three ideas |
| [`stress/`](stress/README.md) | 56 made-up inputs that try to break the templates. Never post these |
| `fonts/` | Source Serif 4 and Geist, with their licenses |

## Make a picture

From this folder:

    node render.mjs                              every example post
    node render.mjs --in POSTS --out PICTURES    a folder of your own posts
    node elements/render.mjs                     the headers, link preview, covers, flyer and slides
    node elements/render.mjs --only link-preview just one of them
    node elements/render.mjs --flyer event.json --out FOLDER
    node elements/render.mjs --slides today.json next.json --out FOLDER
    node overview.mjs                            the sheet above
    node logo/build.mjs                          every logo file

A post is one JSON file, shaped like the examples in `../fixtures`. The command names any picture with
words that are cut off, too small, too faint or touching. When that happens, shorten the words; don't
change the template.

## Checked

- **By eye:** every example post at full size and at phone size, the profile grid, and the logo at 16, 32,
  40 and 110 px on white and on black. All four letters hold at 32 px. On a screen that isn't sharp (1x),
  the openings in the B go faint at that size.
- **By program, with no problems found:** 51 examples, 207 stress pictures, 206 pictures of the club's real
  events, officers and positions, and 900 of random portfolio days with figures missing.
- **Rules, on 469 pages:** the disclaimer and the date are there, every return says "in ETH", the two dollar
  values are together or absent, and no handle appears.
- **Small holdings:** in 3,000 random portfolios, every holding kept its name in the map.
- **In the morning program:** all 23 kinds of post, drawn from the live website and portfolio, and the page
  used from start to finish, with both logos.
- The pages are the same in a browser as in Node. The codes on the flyer and slide open the right address
  when software reads them.

## Not checked

- A real phone, or the Instagram and X apps.
- A printed flyer, or a phone camera on its code.
- A real event photo. There isn't one yet, so the photo layout has only seen a drawn test picture.

## Where the contract or the data fought the design

- **The strip of paper** that ends every post was there for the old BC artwork, which could only sit on
  paper. It stayed, because it signs a post well.
- **Gold.** BC's `#b29d6c` turns brown when it fills a screen, so the kit uses a lighter gold.
- **Area is share, with one exception.** A holding under about 2% would be too small for its name, so the map
  draws it larger than its share: at least 1.6% of the map, at most 4.6%. The third feed page prints the
  exact shares.
- **Portraits** are 720 px wide, too small to fill a post, so they share it with a band of gold.
- **First sentences.** The program puts an event's first sentence on the post, and some are weak there: "New to
  FOBC?", "Welcome back from Thanksgiving."

## To decide

1. Who does a trademark search. Nobody has yet.
2. Ask the Office of Student Involvement before printing anything: the name says "Boston College".
