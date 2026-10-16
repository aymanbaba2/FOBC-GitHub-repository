# Deploy FOBC through GitHub and Vercel

The root `vercel.json` serves `public/` with no installation or build step, plus the
serverless functions in `api/` (`/api/book`, the portfolio feed; no dependencies).
Home is `/` (the old `/home/` URLs redirect there permanently); `cleanUrls` serves
`/events` for `events.html` and redirects `.html` links to the clean path. It also sets
the security headers (CSP, Permissions-Policy) and caches hashed CSS/JS as immutable.
The stamp script (`node scripts/build-site.mjs`) runs locally before a push; CI
(`.github/workflows/check.yml`) refuses a pull request whose pages are not stamped.

## Connect and deploy

1. Create or select the FOBC GitHub repository. Prefer a private repository.
   Push the reviewed website, configuration, and maintenance documentation.
   Exclude node_modules, outputs, local credentials, and club-materials.
2. In Vercel, import that repository with framework **Other** and repository root
   left unchanged. Configuration supplies output `public` and empty install/build
   commands. Select the branch actually pushed as the production branch.
3. Verify the generated deployment before changing domain DNS. Check `/`,
   `/home/` (redirects to `/`), `/events`, `/events.html` (redirects to `/events`), `/join`, assets, and an
   unknown route. Confirm private paths such as `/sheet/Code.gs` return 404.
4. Add `bcfintech.org` to the Vercel project's Domains settings. Use the exact
   DNS records Vercel shows for this project at the existing DNS provider.
   Preserve all email MX/TXT records. Do not change nameservers just to host
   the website on Vercel.
5. Wait for domain verification and HTTPS, then check the custom domain again.
   Future pushes to the selected production branch trigger deployments.

## RSVP release dependency

The Apps Script runs separately from Vercel. Before making the new RSVP form
live, deploy the current `sheet/Code.gs` to the existing Apps Script deployment,
preserving the live spreadsheet/inbox settings. Vishal's source must route to
the **Vishal Karir RSVP** tab. Updating GitHub alone does not deploy Apps Script.

## Status

The private repository is `aymanbaba2/FOBC-GitHub-repository`, connected to the
existing Vercel project `bc-fintech/fintech-of-boston-college`. Production tracks
`main`; `codex/vercel-preview` is available for pre-production validation.
Framework is Other and Root Directory is blank; `vercel.json` supplies the build
and output settings. The existing custom domain redirects `bcfintech.org` to
`www.bcfintech.org`, which is assigned to Production. Preserve this DNS setup.

Release `96ebf9d` was successfully deployed to Production through GitHub and
verified on the custom domain. Home and Events now feature Vishal Karir, and
the event form uses the new event-specific source. Root and `/home` redirect
correctly to `/home/`; extensionless Events and Join routes work. Private source
paths and unknown routes return 404.

The owner confirmed deploying the updated Apps Script before production
publication. No live RSVP was submitted as part of release verification; local
mock tests cover routing and form behavior. For future releases, confirm both
the successful Vercel deployment and live content rather than assuming a push
has shipped.

Official reference: https://vercel.com/docs/project-configuration/vercel-json

## Release checklist: October 2026 redesign

Push to a preview branch first; Vercel builds a preview deployment for every
non-production branch. Merge to `main` only after the preview passes.

- `/` → `/home/`; scroll story plays from the first scroll; captions and figure
  labels change per chapter; the ending table shows live NAV and positions.
- `/portfolio` loads instantly from the snapshot, then shows "Prices live from
  CoinGecko"; DormDAO rank appears only in the top five.
- `/events` and `/events#materials` (calendar in Materials), `/team`, `/join`
  (form fields and payload unchanged), `/chat`, `/thank-you.html`, an unknown
  route (404 page).
- `/about` and `/about.html` → `/join#membership` (permanent).
- Index overlay opens from the header on every page; back/forward restore cleanly.
- Response headers: fonts and `assets/vendor/` cached for a year; other assets a day.
- Phones: real-device check of the story, Index overlay, and Join form.

The Apps Script backend is unchanged by this release.

## Verified release — October 12, 2026

[Release PR #1](https://github.com/aymanbaba2/FOBC-GitHub-repository/pull/1)
merged as `467779ebab0a0e9e577ebf45da9ee58368c4cbaa`. Vercel reported
Production deployment success at
https://fintech-of-boston-college-oeo743vr7-bc-fintech.vercel.app.
The source revision audited on the protected preview was `fbe8881`.
The owner completed Vercel two-factor sign-in to allow preview inspection;
preview protection and DNS were preserved.

Verified on `https://www.bcfintech.org`:

- `/home`, `/home/`, and `/home/index.html`: 308 to `/` (since October 15, 2026; before that `/` redirected to `/home/`).
- Home, Events (extensionless and `.html`), Portfolio, Team, Join, Chat, and
  Thank-you: HTTP 200; Home displays the new WebGL story and live NAV.
- `/about` and `/about.html`: 308 to `/join#membership`.
- Unknown routes, `/sheet/Code.gs`, and `/docs/PRODUCT.md`: HTTP 404.
- Fonts and the vendored Three.js module: one-year immutable cache;
  campus JSON: one-day cache. Served pages/assets include `nosniff`.
- Apex `bcfintech.org`: 308 to `https://www.bcfintech.org/`.

All 199 local HTML resource/anchor references pass. Eight page templates passed
1440px and 375px browser checks. Reduced motion, absent WebGL, no-script mobile
navigation, keyboard/history navigation, lazy slides, and mocked Join
failure/retry/success passed. No real form submissions were sent.
See [the release audit](RELEASE_AUDIT_2026-10-12.md) for findings and remaining
physical-device and throttled-performance checks.
