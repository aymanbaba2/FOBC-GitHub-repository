# FOBC — design system v4

Approved direction (October 2026): **Boston College, in the register of an asset
manager's quarterly letter.** Ivory paper and ink, BC maroon for rules and active
states, BC gold for hairlines and figures, and serif-led typography. The only dark
surface is the Index overlay; Home's scroll story is printed on the same paper.
Tokens live in `public/styles.css` (`:root` for paper, `.dark` for night) and mirror
`brand/palette.json` in the fobc-brand-kit repository.

## Tokens

| Token | Paper | Night (`.dark`) | Use |
| --- | --- | --- | --- |
| `--bg` | `#f6f2ea` | `#120a0c` | Page ground |
| `--surface` / `--raised` | `#fffdf8` / `#eee7da` | `#1b1013` / `#261619` | Panels, wells |
| `--fg` | `#1a1416` | `#f3eee6` | Text |
| `--fg-muted` / `--fg-faint` | `#5e5457` / `#706568` | `#b2a7a2` / `#9b8d8f` | Secondary text and meta |
| `--line` / `--line-strong` | `#ddd4c6` / `#c4b8a6` | ivory at 12% / 24% | Rules |
| `--maroon` | `#8c2232` | same | Index bars, buttons, active rules, h1 accent |
| `--gold` / `--gold-ink` | `#b29d6c` / `#7a6232` | `#c9ae78` / `#d8c08e` | Hairlines and decoration / small gold text |
| `--up` / `--down` | `#2f7a52` / `#b0353f` | `#7fc8a0` / `#e8838e` | Price change and ROI only |

**Type:** Source Serif 4 for headlines, section titles, and large figures
(weight 300–400, slightly tight tracking); Geist for body and UI; Geist Mono for
labels, dates, tickers, and table figures. No italic display accents: emphasis is
color (maroon on paper, gold on night). Roman numerals (I–IV) number categories and lists.

**Shape:** 2px radius, hairline rules, 2px ink rules for section starts, and a 3px
maroon top rule on forms. No shadows, glows, or grain.

**Logo:** always the full-color BC artwork (`assets/brand/logo.svg`). On a dark ground
it sits on a 3px paper-colored tile. Single-color or white versions are not used.

## Page signatures

Every inner page opens with a masthead crumb naming its Index category (I–IV), with a
four-bar glyph whose current bar rises on load, and a 2px ink rule.
- **About** was folded in (October 2026): its coverage list is “What we cover” on Events
  (`#coverage`) and its membership rules are “How membership works” on Join
  (`#membership`). `/about` redirects to `/join#membership`.
- **Events:** the semester as a pixel calendar (one square per day; meetings maroon;
  past days darker; today outlined), built by `events.js` from the `ol.semester-log` list.
- **Portfolio:** an allocation bar (one segment per position, sized by live weight)
  above the tape and table.
- **Team:** a board. A stat line (officers, open seats, schools; counts follow the cards),
  the two chairs at double width, and open seats as hatched cards that point to Join.
- **Join:** three steps drawn as rising bars, with the last in maroon.
- **Chat:** the pitch beside a brand-styled Telegram channel panel showing the kind of
  update posted there, drawn from real recent meetings and labeled as such, then three
  numbered reasons to join.

**Story format: editorial spread.** Captions live in their own paper column (left, ~34%);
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
live weight, maroon for gains and rose for losses. The camera looks straight down, and HTML
cells align to each row: ticker and name on the left; value, weight, and ROI on the right;
a header row and a net asset value total (phones drop the value column and show "NAV").

## Navigation: the Index

The header carries the brand, a live NAV readout (on Home and Portfolio), an
**Index** button, and **Join**. The plain link list in the header is the no-JS fallback.
Index opens a full-screen dialog (focus moves in, Tab is trapped, Escape closes) with
four columns: **I. Learn**, **II. Invest**, **III. People**, **IV. Join**. Each has one
detail line and its links. Each column is a bar: hover or keyboard focus fills it with
maroon from the base, like a bar filling. Columns live in `site/site.json` (`index`); the
stamp script writes them into Home and into each page's `#site-nav` JSON, which `site.js`
reads for the overlay. The Learn column carries the next event (`site.json` → `next`).

Home is the story followed by the same four columns ("Where to next."), then the
footer. Book details live on `portfolio.html`, alumni on `team.html#alumni`, materials on Events.

Shared shell: sticky 68px paper header (night over Home's story) and the footer as a finale.
It has no navigation columns, since the Index overlay and Home's "Where to next." already carry them.
- Left: lockup, one-line description, and 44px square social buttons (X, Telegram, email).
- Right: a serif call to action, "Start with a meeting." with "Bring your questions." in maroon,
  plus a Join FOBC button and a See upcoming events link.
- Then the mono legal line with the not-investment-advice note.
- Then **the pixel wordmark**: "FOBC" in Source Serif rasterized into maroon blocks by `site.js`
  (one cell per ~1/150 of the width), halftoned with a 4×4 Bayer dither that thickens toward the
  bottom edge, where the word bleeds off the page, with faint background dots and rare gold blocks.
  It builds upward once scrolled into view, and blocks near the pointer turn gold. Its height
  is reserved in CSS (27.1% of the width) so drawing it causes no layout shift. Reduced motion
  draws it at once; without JS the serif word stands in. Labeled "Fig. 6 · Chestnut Hill,
  42.3355° N" (hidden on phones).

Without `site.js` the header shows its plain link list: on one row on desktop; on phones it wraps
and scrolls away (not sticky), and the story stage pins to the top instead of under it.
Local CSS/JS references carry a `?v=` content hash written by `scripts/build-site.mjs`; run it after
changing any CSS or JS (Vercel then caches those files as immutable). Home is served at `/`.

Home (v3, "Pixel Planet"), in order:
1. **Scroll story** (`section.story`, `story.js`, three.js 0.169 vendored). 360vh tall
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
   Captions are real HTML chapters (`data-from`/`data-to`), with a left scrim (bottom on
   phones) and a chapter rail. Reduced motion: no scrubbing; four stills are rendered
   once and stacked with their captions. No WebGL or JS: stacked captions plus the
   static SVG cluster.
2. **The index** (`section.home-index`): four columns, as described above, stamped from
   `site.json` (see EVENT_GUIDE).

Portfolio page (`portfolio.html`, `book.js`): NAV, return since inception, and two
conditional figures, the price tape, and a table with units, price and 24h change,
entry, ROI, and value and weight.

Removed as generic in v3/v4: pill eyebrows, numbered section labels, the facts band,
pillar cards, blanket fade-up reveals, italic accent serif, grain, and glows.

### Book data rules
- Composition comes from the DormDAO sheet (BOSTON COLLEGE tab): tokens, entry price
  (column R), invested capital, opening date. Prices and 24h change come from CoinGecko.
  Both are read **server-side** by `api/book.js` (`api/_lib/book-source.js`), cached at the
  edge for a minute, and fetched by `public/book.js` as `/api/book`. Browsers never call the
  sheet or CoinGecko. `node scripts/serve.mjs` runs the same function locally.
- Several lots of one ticker (the sheet lists each purchase) are shown as one position:
  tokens add up, the entry is token-weighted, the date is the first lot's.
- Tickers map to CoinGecko ids in the curated `TICKERS` table in `book-source.js`. A ticker
  missing from it is priced from the sheet, shown by ticker only, and listed in the response's
  `unknown`; add it to the table (never resolve from a symbol search: symbols collide).
- ROI = price ÷ entry − 1. Return = NAV ÷ invested − 1. ETH benchmark = ETH now ÷ ETH
  entry − 1. Outperformance = (1 + return) ÷ (1 + benchmark) − 1, which matches the sheet.
- DormDAO standing ranks BC's live return against other schools' since-inception USD
  returns from the LEADERBOARD tab. **Shown only when BC is in the top 5.** Outperformance
  is **shown only when positive.** Other schools' names and numbers are never shown.
- Fallback: `#book-snapshot` in Home and Portfolio holds the last fetched book, and the
  static table rows, tape, figures, and badges match it, so the first paint and the no-JS
  page agree with the live one. Refresh it with `node scripts/build-site.mjs --refresh-snapshot`
  whenever positions change (the live page is right either way; the snapshot only
  decides what paints first and what shows without JavaScript).

Inner pages: large serif page titles with a maroon second line. Events opens with “What we cover”, a four-column list numbered I–VII. Team portraits are grayscale, colorizing on hover,
with mono maroon roles, followed by the alumni logo grid (`#alumni`). Events uses serif
tabs with a maroon underline, 104px light serif date numerals, and mono location rules.
Join places the form on a white panel with a 3px maroon top rule.

## Link preview and search

`assets/brand/og.png` (1200 × 630, built by `scripts/build-og.mjs`) is the Home hero as a
poster: lockup, "I · Earth", and the headline "The world's markets, / from Chestnut Hill."
(maroon second line) on paper, beside the pixel Earth from `earth.json` turned toward Boston,
with Chestnut Hill as a gold block with a hairline leader to a label. Every page sets a
canonical URL on `https://www.bcfintech.org` (the bare domain redirects there), Open Graph
and `summary_large_image` tags, and titles as `Page | Fintech of Boston College` (no dashes).
Thank-you and 404 are `noindex`. `robots.txt` points to `sitemap.xml`.

## Motion and accessibility

- Story: progress is smoothed (20% per frame); rendering pauses offscreen and in
  background tabs; it redraws on scroll if frames are throttled; DPR is capped at 2
  (1.75 on phones).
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
