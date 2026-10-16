# Fintech of Boston College

## The website is `public/`

**Edit and upload this same folder.** It contains the complete website:
pages, fonts, images, styles, scripts, and redirects. Nothing is installed; the one
script you run (`node scripts/build-site.mjs`) stamps the shared header, footer, and
Index into the pages and is committed with them.

```text
bcfintech.org/
├── public/          ← The only website. Upload this folder. Home is index.html.
├── site/            ← One source for the shared shell: site.json + shell/{head,header,footer}.html
├── scripts/         ← build-site.mjs (stamp), check-site.mjs (checks), serve.mjs (preview),
│                       build-og.mjs (link preview), build_planet_data.py (story map data)
├── docs/            ← Deployment, event publishing, and maintenance guides.
├── api/             ← Vercel serverless functions: book.js (portfolio feed) and its _lib/.
├── sheet/           ← Google Apps Script backend; not part of the website upload.
├── club-materials/  ← Private archive (ignored by Git): decks by event, templates, memos.
└── README.md
```

## Preview, stamp, check

```bash
node scripts/serve.mjs
```

serves `public/` at http://localhost:4173 with production's clean URLs (`/events`) and runs
`api/book.js` at `/api/book`, so the portfolio is live in previews too.
After editing `site/site.json`, a shell partial, or any CSS/JS:

```bash
node scripts/build-site.mjs && node scripts/check-site.mjs
```

The stamp rewrites the blocks between `<!-- @shell:… -->` markers in every page and
gives each CSS/JS reference a content hash. The check fails on a broken local link,
a missing `alt`, a page without one h1, a leftover placeholder, or a stale hash. CI runs
both on every pull request.

## Deploy to Vercel with GitHub

The root `vercel.json` serves `public/` with no install or build step and keeps
the existing Home and Events URLs. Follow [the Vercel deployment guide](docs/VERCEL_DEPLOYMENT.md)
for repository import, domain setup, and the separate Apps Script release.

## Alternative: Cloudflare Pages

For manual deployment, upload **`public/`**, not the entire repository.
For Git-connected Pages, use:

| Setting | Value |
| --- | --- |
| Framework | None |
| Root directory | Leave blank |
| Build command | `exit 0` |
| Output directory | `public` |

Follow the [deployment guide](docs/DEPLOYMENT.md) for complete instructions.
The folder is ready to upload, but nothing is automatically published.

## Make changes

Pages: Home (`index.html`), Events, Portfolio, Team, Join, Chat, plus Thank-you
and 404 (all in `public/`). Links between pages use clean root URLs (`/events`).
`/about` permanently redirects to `/join#membership`; so do the old `/home/` URLs, to `/`.

- Shared shell and the Index columns: `site/site.json` and `site/shell/`. The next
  event (Home's Learn column and the Index overlay) is `site.json` → `next`.
  The standing meeting line (footer and Join) is `site.json` → `meetings.line`.
- Home: `public/index.html` (scroll story + the four-column Index).
- Events and materials: `public/events.html` and `public/events.js`. Follow the
  [event publishing guide](docs/EVENT_GUIDE.md) to keep Home's Learn column,
  the Events list, and the semester calendar aligned.
- Join: `public/join.html` and `public/join.js`.
- Shared appearance: `public/styles.css` and `public/mobile.css`; the Index
  navigation: `public/site.js`.
- Home scroll story: `public/story.js` (three.js; data in `public/assets/data/`, rebuilt by
  `scripts/build_planet_data.py`).
- Live portfolio: `api/book.js` (a Vercel function; reads the DormDAO sheet and CoinGecko
  server-side, cached a minute) and `public/book.js`, which renders it. `node scripts/serve.mjs`
  runs the function locally. After positions change: `node scripts/build-site.mjs --refresh-snapshot`,
  and add any new ticker to `TICKERS` in `api/_lib/book-source.js`.
- [Design conventions](docs/DESIGN.md), [product context](docs/PRODUCT.md),
  and [validation notes](docs/VALIDATION.md).
- Link previews: every page carries canonical, Open Graph, and Twitter tags pointing at
  `public/assets/brand/og.png`. Regenerate it after changing the hero headline or brand:
  `npm i --no-save playwright-core && node scripts/build-og.mjs`. `public/sitemap.xml` is
  written by the stamp from each page's `@page` comment.
- Brand guides, slide and social templates, and caption starters live in the separate
  **fobc-brand-kit** repository. Keep its `brand/palette.json` in step with `styles.css`.

Upload `public/` again after editing, or push changes through your connected
Pages repository. There is no generated duplicate to refresh.

Forms send to the live Sheet even in local previews. Mock requests while testing.
Full-time eligibility is assumed; Join sends `full_time: "yes"` automatically.
New club-run event RSVPs require explicit backend routing; partner events use
their organizer's registration link.

Everything placed in `public/` is public. Keep private documents and working
files outside it. `club-materials/` (past decks, investment memos, member data) is ignored by Git
(see `.gitignore`); retain your own backup of those materials. The Sheet backend is deployed separately in Google Apps Script.
