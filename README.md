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
├── club-materials/  ← Slides, logo originals, and saved working files; not uploaded.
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

- Home: `public/home/index.html`.
- Events and slides: `public/events.html`. Follow the
  [event publishing guide](docs/EVENT_GUIDE.md) to keep Home and Events aligned.
- Join: `public/join.html` and `public/join.js`.
- Shared appearance: `public/styles.css`; navigation: `public/site.js`.
- Home animation: `public/home-motion.js`; holdings: `public/portfolio.js`.
- [Design conventions](docs/DESIGN.md), [product context](docs/PRODUCT.md),
  and [validation notes](docs/VALIDATION.md).

Upload `public/` again after editing, or push changes through your connected
Pages repository. There is no generated duplicate to refresh.

Forms send to the live Sheet even in local previews. Mock requests while testing.
Full-time eligibility is assumed; Join sends `full_time: "yes"` automatically.
New club-run event RSVPs require explicit backend routing; partner events use
their organizer's registration link.

Everything placed in `public/` is public. Keep private documents and working
files outside it. `club-materials/` is ignored by Git; retain your own backup
of those materials. The Sheet backend is deployed separately in Google Apps Script.
