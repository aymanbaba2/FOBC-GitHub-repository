# Fintech of Boston College

The website at [www.bcfintech.org](https://www.bcfintech.org), and the club's [brand kit](fobc-brand-kit/README.md):
the logo, posts, captions, and slides. The website is plain HTML, CSS, and JavaScript. There is nothing
to install, and Vercel publishes whatever is on `main`.

```text
bcfintech.org/
├── public/          ← The website. Everything in here is public. Home is index.html.
├── site/            ← What every page shares: site.json (names, links, the Index, events)
│                       and shell/{head,header,footer}.html
├── scripts/         ← build-site.mjs (stamp), check-site.mjs (checks), serve.mjs (preview),
│                       build_planet_data.py (story map data), lib/, test/,
│                       fonts/ (the serif's source)
├── api/             ← One Vercel function: book.js, the live portfolio
├── sheet/           ← The Google Apps Script behind the Join and RSVP forms
├── drafts/          ← Pages that aren't live yet
├── docs/            ← Events, deployment, design, product, and validation notes
└── fobc-brand-kit/  ← The brand kit, and the program that prepares each day's posts
```

**This repository is public.** Two folders stay on your computer, because Git ignores them:
`club-materials/` (past decks, investment memos, member data) and `outputs/` (finished pictures and
files). Keep a backup of `club-materials/`. The brand kit leaves out a few files of its own, listed in
[its README](fobc-brand-kit/README.md#this-repository-is-public).

## Preview, stamp, check

```bash
node scripts/serve.mjs
```

serves `public/` at http://localhost:4173 with production's clean URLs (`/events`), redirects, and
security headers, and runs `api/book.js` at `/api/book`, so the portfolio is live in previews too.
**The Join and RSVP forms are live there too:** sending one adds a real row to the club Sheet. Mock
requests while testing.

After editing `site/site.json`, a shell partial, or any CSS/JS:

```bash
node scripts/build-site.mjs && node scripts/check-site.mjs && node --test scripts/test/*.test.mjs
```

The stamp rewrites the blocks between `<!-- @shell:… -->` markers in every page and
gives each CSS/JS reference a content hash. The check fails on a broken local link,
a missing `alt`, a page without one h1, a leftover placeholder, or a stale hash. The tests cover
event cards, number formats, live prices, and the portfolio math. CI runs all three on every pull request,
and the brand kit's tests with them, because the morning program reads the website's pages.

## Publish

Open a pull request. When CI and Vercel's preview both pass, merge it into `main`, and Vercel puts it
live. The [deployment guide](docs/DEPLOYMENT.md) covers the domain, the release checklist, and the Apps
Script, which is deployed by hand.

## Make changes

Pages: Home (`index.html`), Events, Portfolio, Team, Join, Chat, plus Thank-you
and 404. Links between pages use clean root URLs (`/events`).
`/about` permanently redirects to `/join#membership`; so do the old `/home/` URLs, to `/`.

- **Events:** one entry in `site/site.json` → `upcoming` makes the card, RSVP form, calendar link,
  and Index line, and they leave the site by themselves when the event ends. Follow the
  [event guide](docs/EVENT_GUIDE.md), which also covers publishing a meeting's materials and what
  the site says between semesters.
- **Header, footer, Index:** `site/site.json` and `site/shell/`.
- **Home:** `public/index.html`. Its scroll story is `public/story.js` (WebGL2, no library) and
  `public/story.css` (its pinned layout); the maps are in `public/assets/data/`, rebuilt by
  `scripts/build_planet_data.py`.
- **Join:** `public/join.html` and `public/join.js`. Full-time eligibility is assumed; the form sends
  `full_time: "yes"` by itself.
- **Appearance:** `public/styles.css` and `public/mobile.css`; the Index navigation is `public/site.js`.
  [Design conventions](docs/DESIGN.md).
- **Portfolio:** `api/book.js` reads the DormDAO sheet and CoinGecko, works out every figure, and
  answers from Vercel's edge, fresh each minute. `public/book.js` prints it, and asks again every
  minute while the page is in view. If the sheet is slow, the last positions it gave
  (`api/_lib/book-snapshot.json`) stand in at live prices.
  After positions change: `node scripts/build-site.mjs --refresh-snapshot`, and add any new
  ticker to `TICKERS` in `api/_lib/book-source.js`.
- **Link preview:** the picture people see when someone sends a link is `public/assets/brand/og.png`.
  The brand kit draws it: `node v5/design/elements/render.mjs --only link-preview` in
  `fobc-brand-kit/`, then copy `v5/design/elements/link-preview.png` over it and stamp. Its
  address changes with the picture, so apps fetch the new one.
- **Fonts:** `scripts/fonts/` holds the full serif; `python3 scripts/fonts/build-serif.py` cuts the
  small files the site loads. A changed font needs a new file name, since browsers keep the old one.

Also: [product context](docs/PRODUCT.md) and [validation notes](docs/VALIDATION.md).
