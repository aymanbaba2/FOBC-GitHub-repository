# Fintech of Boston College

## The website is `public/`

**Edit and upload this same folder.** It contains the complete, final website:
pages, fonts, images, styles, scripts, and redirects. No build, install, or copy
step is required. Open [public/index.html](public/index.html) to preview it.

```text
bcfintech.org/
├── public/          ← The only website. Upload this folder.
├── docs/            ← Deployment, event publishing, and maintenance guides.
├── sheet/           ← Google Apps Script backend; not part of the website upload.
├── club-materials/  ← Private archive (ignored by Git): decks by event, templates, memos.
├── scripts/         ← build_planet_data.py (story map data), build-og.mjs (link preview).
└── README.md
```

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

Pages: Home (`home/index.html`), Events, Portfolio, Team, Join, Chat, plus Thank-you
and 404 (all in `public/`). `/about` permanently redirects to `/join#membership`.

- Home: `public/home/index.html` (scroll story + the four-column Index).
- Events and materials: `public/events.html` and `public/events.js`. Follow the
  [event publishing guide](docs/EVENT_GUIDE.md) to keep Home's Learn column,
  the Events list, and the semester calendar aligned.
- Join: `public/join.html` and `public/join.js`.
- Shared appearance: `public/styles.css` and `public/mobile.css`; the Index
  navigation: `public/site.js`.
- Home scroll story: `public/story.js` (three.js; data in `public/assets/data/`, rebuilt by
  `scripts/build_planet_data.py`); live portfolio: `public/portfolio.html` + `public/book.js` (DormDAO sheet + CoinGecko).
- [Design conventions](docs/DESIGN.md), [product context](docs/PRODUCT.md),
  and [validation notes](docs/VALIDATION.md).
- Link previews: every page carries canonical, Open Graph, and Twitter tags pointing at
  `public/assets/brand/og.png`. Regenerate it after changing the hero headline or brand:
  `npm i --no-save playwright-core && node scripts/build-og.mjs`. `public/robots.txt` and
  `public/sitemap.xml` list the six public pages; bump `lastmod` when they change.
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
