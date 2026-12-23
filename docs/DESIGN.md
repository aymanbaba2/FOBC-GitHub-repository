# FOBC — the website's design

**Boston College, in the register of an asset manager's quarterly letter** (approved October 2026).
Ivory paper and ink, BC maroon for rules and active states, BC gold for hairlines and figures, and
serif-led typography. The only dark surface is the Index overlay; Home's scroll story is printed on the
same paper. Tokens live in `public/styles.css` (`:root` for paper, `.dark` for night).

**Brand v5, adopted December 23, 2026.** The site takes from it the logo, the lit gold, the three
colors of a position, and the block letters: the footer's FOBC, "Soon" on Events, and the link preview.
The pages keep the layout they had. The whole brand is in [the kit](../fobc-brand-kit/README.md).

## Tokens

| Token | Paper | Night (`.dark`) | Use |
| --- | --- | --- | --- |
| `--bg` | `#f6f2ea` | `#120a0c` | Page ground |
| `--surface` / `--raised` | `#fffdf8` / `#eee7da` | `#1b1013` / `#261619` | Panels, wells |
| `--fg` | `#1a1416` | `#f3eee6` | Text |
| `--fg-muted` / `--fg-faint` | `#5e5457` / `#706568` | `#b2a7a2` / `#9b8d8f` | Secondary text and meta |
| `--line` / `--line-strong` | `#ddd4c6` / `#c4b8a6` | ivory at 12% / 24% | Rules |
| `--field` | `#978a76` | – | Outlines of form fields and checkboxes, 3:1 on white |
| `--maroon` | `#8c2232` | same | Index bars, buttons, active rules, h1 accent |
| `--gold` / `--gold-ink` | `#b29d6c` / `#7a6232` | `#c9ae78` / `#d8c08e` | Hairlines and decoration / small gold text |
| `--lit` | `#e3c47a` | same | Brand v5's gold: filled areas only, with `--maroon-deep` on it. Never text on paper |
| `--gain` / `--loss` / `--stone` | `--lit` / `#8c2232` / `#cdc2b0` | same | A position that gained on ETH / lost to it / ETH itself. Areas and bars |
| `--mark` | `--maroon` | `--lit` | The logo |
| `--up` / `--down` | `#2f7a52` / `#b0353f` | `#7fc8a0` / `#e8838e` | Returns, always in ETH. ETH itself, at 0.0%, takes neither |

**Type:** Source Serif 4 for headlines, section titles, and large figures
(weight 300–400, slightly tight tracking); Geist for body and UI; Geist Mono for
labels, dates, tickers, and table figures. No italic display accents: emphasis is
color (maroon on paper, gold on night). Roman numerals (I–IV) number categories and lists.

**Shape:** 2px radius, hairline rules, 2px ink rules for section starts, and a 3px
maroon top rule on forms. No shadows, glows, or grain.

**Logo:** four block letters in one square, a tall F with O, B, and C beside it
(`assets/brand/logo.svg`; the browser tab's `favicon.svg` is redrawn for small sizes). It is drawn in
place in the header and footer: maroon on paper, lit gold on night, no tile behind it. Never redraw,
stretch, or recolor it, put it on a photo, or join it to Boston College's eagle, seal, or letters. Keep
clear space as wide as the F's stem, 3 of the logo's 16 squares. Smallest size: 24px.

**Block letters** are for one word at a time, drawn as shapes and never set as text: a headline, not a
second logo. Tall means coming, flat means over. They are cut to fill the width they are given.

## Page signatures

Every inner page opens with a masthead crumb naming its Index category (I–IV), with a
four-bar glyph whose current bar rises on load, and a 2px ink rule.
- **About** was folded in (October 2026): its membership rules are “How membership works” on Join
  (`#membership`), and what the club covers is the campus chapter on Home. `/about` redirects to
  `/join#membership`.
- **Events:** the semester as a pixel calendar (one square per day; meetings maroon;
  past days darker; today outlined), built by `events.js` from the `ol.semester-log` list. Each
  meeting shows its title slide; a Google Slides deck opens in place when asked for. With no event
  listed, Upcoming is one panel: "SOON" in block letters on lit gold beside a serif line saying new
  meeting times are coming (`site.json` → `meetings.pending`).
- **Portfolio:** an allocation bar (one segment per position, exactly as wide as its live weight, in the
  three colors of a position, with a key under it; a label shows only where it fits) above the tape and
  table. The tape has a pause button.
- **Team:** a board. A stat line (officers, open seats, schools; counts follow the cards),
  the two chairs at double width, and open seats as one compact row that points to Join.
- **Join:** three steps drawn as rising bars, with the last in maroon.
- **Chat:** the pitch beside a brand-styled Telegram channel panel showing the kind of
  update posted there, drawn from real recent meetings and labeled as such, then three
  numbered reasons to join.

**Story format: editorial spread.** Captions live in their own paper column (left, ~34%, 440px at most);
the scene is a figure pinned immediately below the header and out to the page's right
edge (hairline on its left and bottom), labeled per chapter ("Fig. 1 · Earth" …
"Fig. 5 · DormDAO portfolio, live"). Nothing overlaps the scene. On phones the figure
fills the top 60% edge to edge and the caption sits below. Phones omit the redundant Fig. labels; the Roman chapter kicker identifies each scene. Captions are set like a book page: a running head
(maroon mono kicker, "III · Chestnut Hill", over a hairline) pinned at the column top, and
the heading and text starting on a fixed line 38% down the column (28% for the longer
intro), so nothing jumps between chapters. Phones stack kicker, heading, and text under the figure. A compact chapter rail (I–V, current label shown, maroon progress line)
sits at the foot of the caption column.
The stage is pinned below the header from page top, with no preliminary page shift. Scroll progress and the dive both begin at the first scroll pixel. A maroon pixel field covers the globe-to-map handoff (p .16–.37), then opens outward to reveal the coastline at viewport scale; the globe finishes facing Boston before the handoff. Greater Boston’s caption remains visible through p .34.

**Campus topics.** During chapter IV the seven topics (from the hidden
`ul.topic-source` list) rise as tags pinned to the tallest BC buildings, away from Gasson.

**Portfolio table.** At the end the campus blocks rebuild as the portfolio table: one row
per position (sorted by weight), each bar made of blocks with length proportional to the
live weight: lit gold gained on ETH, maroon lost to it, stone is ETH. The camera looks straight down, and HTML
cells align to each row: ticker and name on the left; value in ETH, weight, and return on the right;
a header row and a net asset value total (phones drop the value column and show "NAV").

## Navigation: the Index

The header carries the brand, a live NAV readout (on Home and Portfolio), an
**Index** button, and **Join**. The plain link list in the header is the no-JS fallback.
Index opens a full-screen dialog (focus moves in, Tab is trapped, Escape closes) with
four columns: **I. Learn**, **II. Invest**, **III. People**, **IV. Join**. Each has one
detail line and its links. Each column is a bar: hover or keyboard focus fills it with
maroon from the base, like a bar filling. Columns live in `site/site.json` (`index`); the
stamp script writes them into Home and into each page's `#site-nav` JSON, which `site.js`
reads for the overlay. The Learn column carries the first event in `site.json` → `upcoming`
that hasn't ended, decided in the browser, so it changes by itself.

Home is the story followed by the same four columns ("Where to next."), then the
footer. Book details live on `portfolio.html`, alumni on `team.html#alumni`, materials on Events.

Shared shell: sticky 68px paper header (night over Home's story) and the footer as a finale.
It has no navigation columns, since the Index overlay and Home's "Where to next." already carry them.
- Left: lockup, one-line description, and 44px square social buttons (X, Telegram, email).
- Right: a serif call to action, "Start with a meeting." with "Bring your questions." in maroon,
  plus a Join FOBC button and a See upcoming events link.
- Then the mono legal line with the not-investment-advice note.
- Then **the pixel wordmark**: "FOBC" in the brand's block letters, an inline SVG that `site.js`
  redraws as maroon blocks (one cell per ~1/150 of the width), halftoned with a 4×4 Bayer dither that
  thickens toward the bottom edge, where the word bleeds off the page, with faint background dots and
  rare gold blocks. It builds upward once scrolled into view, and blocks near the pointer turn gold. Its
  height is reserved in CSS (27.1% of the width) so drawing it causes no layout shift. Reduced motion
  draws it at once; without JS the plain SVG stands in. Labeled "Fig. 6 · Chestnut Hill,
  42.3355° N" (hidden on phones).

Without `site.js` the header shows its plain link list: on one row on desktop; on phones it wraps
and scrolls away (not sticky), and the story stage pins to the top instead of under it.
Local CSS/JS references carry a `?v=` content hash written by `scripts/build-site.mjs`; run it after
changing any CSS or JS (Vercel then caches those files as immutable). Home is served at `/`.
Hovering over or pressing a link fetches that page early (`public/prefetch.json`, sent as a
`Speculation-Rules` header; Chromium browsers only).

Home (v3, "Pixel Planet"), in order:
1. **Scroll story** (`section.story`, `story.js`, WebGL2 with no library). 360vh tall
   (340vh on phones), printed on paper: maroon pixel Earth with an ink star chart, maroon
   map, maroon campus among warm-grey neighbors, then the portfolio map with a sticky full-screen canvas. Native scroll drives one
   continuous, log-scale zoom between three pixel layers, with a covered globe-to-map scale handoff:
   - p 0–.13: Earth as square tiles (Natural Earth land mask on a Fibonacci sphere),
     beside the h1 (above it on phones); Boston marked in gold.
   - .0–.14: the globe turns toward Boston as the camera starts its dive.
   - .16–.37: a maroon pixel field connects the globe to the regional map, revealing outward.
   - .34–.53: pixel map of Greater Boston (Natural Earth coastline minus OSM water:
     Charles, Mystic, reservoirs); labels for Boston, Cambridge, Chestnut Hill.
   - .57–.84: BC campus from OSM footprints, extruding as voxels in a ripple from
     Gasson Hall (gold); surrounding neighborhood in dim grey; isometric tilt and orbit.
   - .8–1: the campus blocks rebuild as the portfolio table (see above).
   Captions are real HTML chapters (`data-at`, where each begins) with a chapter rail; focus on a
   link in a hidden chapter brings the story to it. `story.css` pins the layout before the first
   paint, so the headline never moves; `styles.css` has the plain version. Reduced motion: no
   scrubbing; each chapter gets a still, drawn once. No WebGL or JS: the captions alone, as plain
   pages. The globe draws first, from `assets/data/earth.js`; the map and campus follow.
2. **The index** (`section.home-index`): four columns, as described above, stamped from
   `site.json` (see EVENT_GUIDE).

Portfolio page (`portfolio.html`, `book.js`): four figures that read as a sum (what the book
started with, what it is worth, its return in ETH, and its DormDAO rank when that is shown), the
allocation bar, the price tape, and a table with units, price and 24h change, then cost, value,
and return in ETH.

Removed as generic in v3/v4: pill eyebrows, numbered section labels, the facts band,
pillar cards, blanket fade-up reveals, italic accent serif, grain, and glows.

### Book data rules
- The server works out every figure and sends only ours; `book.js` prints them. If the sheet
  doesn't answer in time, the last positions it gave stand in at live prices, and `positionsAsOf`
  says from when. Home's sentence reads "priced live", or "priced December 23" when it isn't.
- Percentages have one decimal, prices under a dollar four, and minus is a true minus (−).
  `scripts/lib/format.mjs` and `book.js` share the rules; a test compares them.
- **Every return is measured in ETH**, on every page: ETH is the book's benchmark, and the
  book was started with it (the club's decision, December 23, 2026). Dollars are only a price or a
  value: what a token costs, what the book is worth. Never print a return in dollars, and never
  print a return without "in ETH" beside it or in the heading above it. Where a page gives the
  book's value in dollars, it gives what it began with too: ETH fell in between, so a return in ETH
  beside today's dollars alone reads as a gain in dollars.
- Composition comes from the DormDAO sheet (BOSTON COLLEGE tab): tokens, cost in ETH (column L),
  entry price (column R), invested capital in ETH and dollars, opening date. Prices and 24h change
  come from CoinGecko.
  Both are read **server-side** by `api/book.js` (`api/_lib/book-source.js`), cached at the
  edge for a minute, and fetched by `public/book.js` as `/api/book`. Browsers never call the
  sheet or CoinGecko. `node scripts/serve.mjs` runs the same function locally.
- **Prices keep themselves current.** A page in view asks again every minute; a tab that was hidden asks
  as soon as it is looked at. If the answer is an old copy, it asks again after 5, 10, and 20 seconds.
  The note on Portfolio says "Prices live from CoinGecko · updated 4:45 PM", or gives the date of the
  prices when they are older than 15 minutes. When CoinGecko turns down two requests in a row, the last
  good prices stand for ten minutes, under their own time.
- Several lots of one ticker (the sheet lists each purchase) are shown as one position:
  tokens and cost add up, the entry is token-weighted, the date is the first lot's.
- Tickers map to CoinGecko ids in the curated `TICKERS` table in `book-source.js`. A ticker
  missing from it is priced from the sheet, shown by ticker only, and listed in the response's
  `unknown`; add it to the table (never resolve from a symbol search: symbols collide).
- Return = NAV in ETH ÷ ETH invested − 1. A position's return = its value in ETH ÷ its cost in
  ETH − 1. Both match the sheet's own "ROI (ETH)". 24h change = the token's change ÷ ETH's change.
  ETH is always 0.0%. Never work a position's return out from its dollar return: each one was
  bought at a different ETH price. The sheet's "7D Change (ETH)" is a subtraction, so ours differs.
- A return is shown whether it is good or bad. A figure that can't be worked out is a dash.
- DormDAO standing: BC's place by return in ETH since inception, from the LEADERBOARD tab (column
  F, which DormDAO ranks by). **Shown only when BC is in the top 5.** If a school's return is
  missing there, the last full ranking stands while it is still possible; after that, no rank is
  shown. Other schools' names and numbers are never kept or shown.
- Fallback: `#book-snapshot` in Home and Portfolio holds the last fetched book, and the
  static table rows, tape, figures, and badges match it, so the first paint and the no-JS
  page agree with the live one. Refresh it with `node scripts/build-site.mjs --refresh-snapshot`
  whenever positions change (the live page is right either way; the snapshot only
  decides what paints first and what shows without JavaScript).

Inner pages: large serif page titles with a maroon second line. Team portraits are grayscale, colorizing on hover,
with mono maroon roles, followed by the alumni logo grid (`#alumni`). Events uses serif
tabs with a maroon underline, 104px light serif date numerals, and mono location rules.
Join places the form on a white panel with a 3px maroon top rule.

## Link preview and search

`assets/brand/og.png` (1200 × 630) is what people see when someone sends a link. It is built in bands,
like a post: "The world’s markets, from Chestnut Hill." in the serif on maroon, FINTECH in block letters
on lit gold, and a strip of paper with the logo, the full name, and bcfintech.org. The brand kit
draws it (`v5/design/elements/render.mjs --only link-preview`). The stamp adds a hash of the picture to
its address, so apps that remember an old preview fetch the new one. Every page sets a
canonical URL on `https://www.bcfintech.org` (the bare domain redirects there), Open Graph
and `summary_large_image` tags, and titles as `Page | Fintech of Boston College` (no dashes).
Thank-you and 404 are `noindex`. `robots.txt` points to `sitemap.xml`.

## Motion and accessibility

- Story: progress is smoothed by time, not by frame, so it feels the same at 60 and 120 Hz.
  Rendering pauses offscreen and in background tabs, idles at half rate, and stops once the
  finished table is still. DPR is capped at 2 (1.75 on phones).
- Buttons and links: 180–260ms color and arrow-nudge transitions; underline
  draws in on text links.
- Focus: 2px maroon outline (gold on night), 3px offset.
- Keep keyboard access, skip link, mobile menu Escape/focus-out, Events tab
  arrow/Home/End navigation, and no-JS fallbacks from v1.

## Mobile (below 768px, `mobile.css`)

Navigation on phones is the header alone: brand, Index, and Join. The fixed bottom
quick-nav bar was removed in October 2026 because it duplicated the Index. The story keeps the same chapters: the globe sits
above the headline, captions sit at the bottom over a scrim, and buttons go full
width. Portfolio figures are 2×2 and the table becomes a mono asset list; officers use compact rows with a
biography disclosure; slide previews load only when expanded.
