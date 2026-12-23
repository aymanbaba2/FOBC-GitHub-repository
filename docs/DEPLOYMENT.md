# Deployment

The site runs on Vercel, from the GitHub repository `aymanbaba2/FOBC-GitHub-repository`.
Vercel publishes `main` to [www.bcfintech.org](https://www.bcfintech.org) and builds a preview for every
other branch.

**The repository is public** (since December 23, 2026). On its free plan, Vercel builds a private
repository only for the owner of the Vercel team, and it refused both of ours. So never commit anything
the club wouldn't publish: member lists, investment memos, contact details, passwords, or keys.

## Publish a change

1. Work on a branch. Before you push, stamp and check the pages (see the [README](../README.md)).
2. Open a pull request. GitHub runs the checks (`.github/workflows/check.yml`) and refuses pages that
   aren't stamped; Vercel builds a preview of the branch.
3. Look at the preview, then merge into `main`.
4. Look at the live site. A push that failed to deploy looks the same from GitHub as one that worked.

**To undo a release:** in Vercel, open Deployments, find the last good one, and choose Promote to
Production. Then revert the pull request on GitHub, so `main` matches.

## What to look at after a release

- Home: the story plays from the first scroll and ends on the live portfolio.
- Portfolio: the saved figures show at once; within seconds the line reads "Prices live from CoinGecko ·
  updated" with the time. The DormDAO rank appears only in the top five.
- `/events`, `/events#materials`, `/team`, `/join`, `/chat`, and an unknown address (the 404 page).
- `/home/` goes to `/`; `/about` goes to `/join#membership`; `/events.html` goes to `/events`.
- `/sheet/Code.gs`, `/docs/PRODUCT.md`, and `/fobc-brand-kit/README.md` are 404: only `public/` is served.
- The Index opens from the header on every page, and back and forward work.
- Paste a link into a chat: the new preview picture appears.
- Send no forms. They reach the club's real Sheet.

## How it is set up

`vercel.json` serves `public/` with no install or build step, and the function in `api/` (`/api/book`, the
portfolio; no dependencies). It also holds the redirects, clean addresses, security headers, and caching:
fonts, CSS, and JS for a year (their addresses change with their contents), other assets for a day and then
refreshed behind the visitor.

- **Vercel project:** `bc-fintech/fintech-of-boston-college`. Framework: Other. Root directory: blank.
  Production branch: `main`. Previews ask for a Vercel sign-in.
- **Domain:** `bcfintech.org` redirects to `www.bcfintech.org`. The club's email runs on the same domain, so
  leave the MX and TXT records alone, and don't change nameservers.
- **Reference:** [vercel.json](https://vercel.com/docs/project-configuration/vercel-json)

## The forms' back end

Join and RSVP send to a Google Apps Script, which files them in the club Sheet. `sheet/Code.gs` is its
source, and pushing to GitHub does not deploy it. The [event guide](EVENT_GUIDE.md#where-rsvps-go) has the
steps. A new event needs no change there.

## Past releases

What each release checked is in [VALIDATION.md](VALIDATION.md).

- **October 12, 2026:** the redesign, [PR #1](https://github.com/aymanbaba2/FOBC-GitHub-repository/pull/1).
- **October 15, 2026:** Home moved from `/home/` to `/`.
- **December 23, 2026:** faster pages, live prices every minute, returns in ETH, and the new logo.
