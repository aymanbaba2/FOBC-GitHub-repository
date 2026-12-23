# Website validation

What was checked, newest first. Entries from before October 12, 2026 describe designs that have since
been replaced; they are in this file's Git history.

## December 23, 2026 — speed, live prices, returns in ETH, and the new logo

- Weight on a phone, first visit: Home 380 → 165 KB (scripts 172 → 26), Team 338 → 192, Events 199 → 131,
  Portfolio 198 → 130. Load on a simulated phone (slow 4G, 4× slower CPU, median of 3): Home 2.2 → 1.2 s,
  Team 2.1 → 1.3, Events 1.4 → 1.0, Portfolio 1.4 → 1.0. Where it came from: subset serif, 320 px
  portraits, slide covers as images, and the Home story drawn without three.js.
- Headlines no longer move while the page loads: the fallback font now takes the same room as the serif.
- `/api/book` with the club's sheet slow or down: the page keeps its printed figures, and the server
  answers from `api/_lib/book-snapshot.json` with fresh prices. Other schools' returns are not kept.
  An answer without its ETH figures is turned down, and the printed ones stay.
  Production answered 503 after about 7 s on two of three tries today, before this release;
  seven more tries around 4 PM all answered.
- Every return is now measured in ETH, the book's benchmark. Our figures match the sheet's "ROI
  (ETH)" for all eight positions at the sheet's own prices, and the book's return within 0.1 point.
  By that measure BC was #2 of 17 in DormDAO at 3 PM and #3 by 5 PM; the site, which follows the
  leaderboard, had said #1, from returns in dollars. Portfolio (10 widths) and Home's chart (8), from
  320 to 1440 px: no figure wraps or overlaps, and nothing scrolls sideways.
- One entry in `site/site.json` makes the card, form, calendar file, structured data, and nav line. A
  finished event leaves the page by itself; checked before, during, and after a made-up meeting.
- RSVP and Join, with the Sheet mocked: empty forms, a dropped connection, a server error, a retry, and the
  fields that are sent. Nothing went to the live Sheet.
- Chromium: every page at 390 and 1440 px; Home also from 360 to 1920 px wide, in landscape, with reduced
  motion, without JavaScript, and without WebGL. No sideways scroll and no script errors. Keyboard
  through the Index and the story. WebKit (Safari 18.0's engine): every page loads without errors or
  overflow.
- `scripts/serve.mjs` answers with production's headers, redirects, and 404.
- Live prices: CoinGecko is asked twice before the server falls back on the last good prices, which stand
  for ten minutes under their own time. The page asks again every minute while it is in view, and after 5,
  10, and 20 seconds if it was given an old copy. Five tests cover this, with a slow sheet, a refused
  request, and a hidden tab.
- Between semesters: with no event listed, Events shows the "Soon" panel, and the Index, Home, Join, and
  the footer say new meeting times are coming. The two old lines are kept in the event guide.
- The new logo in the header, footer, 404 page, browser tab, and phone icon; the footer's FOBC and the link
  preview in the same block letters. The header fits 390, 360, and 320 px without wrapping.
- 24 tests in `scripts/test/`, run by CI with the page and link checks.
- After the release, on www.bcfintech.org (published 5:09 PM): all pages answer, with the new files. In a real
  browser, Home and Portfolio show "Prices live from CoinGecko" within a third of a second and ask again a
  minute later; `/api/book` answered 15 of 15 tries in under a second. December 7's RSVP is gone, the new
  link preview is served, `bcfintech.org` and `/home/` redirect, and `/sheet/Code.gs` and
  `/docs/PRODUCT.md` are 404. No form was sent.
- Not checked: real phones, and whether Chrome prefetches in production (`public/prefetch.json`).

## October 12 — Home scroll refinements

Removed mobile Fig. labels while retaining the Roman chapter kickers. The globe
faces Boston earlier, fills the figure with maroon pixels, then reveals the
regional coastline outward at viewport scale. Greater Boston’s caption continues
through the handoff. The sticky stage starts below the header and its progress
counts the first scroll pixel, removing the preliminary page shift and zoom pause.

Verified at 1440×900 and 375×812: stage top stays at 68px / 64px from progress 0
to .015; mobile Fig. labels take no space; no horizontal overflow; pixel field,
coastline reveal, and final portfolio render correctly. Reduced motion renders
four static chapter images with explicit offscreen dimensions (the hidden canvas
previously produced empty images). JavaScript syntax and diff whitespace checks
pass. Physical-device testing remains a follow-up.

## October 12 — production release and audit

[PR #1](https://github.com/aymanbaba2/FOBC-GitHub-repository/pull/1), after a local audit and a Vercel
preview. Checked on `www.bcfintech.org`: every page, the redirects, the 404s for private paths, and the
cache and security headers.

The audit corrected secondary-text contrast, phone navigation without scripts, what a screen reader
could reach behind the open Index, its state after going back, and the `#materials` and `#upcoming`
links. No form was sent. Real phones and slow connections were left for later.

## October 12 — load audit, running head, portrait focus

- Portfolio (and the Home Index NAV) now paint the saved snapshot instantly and swap in
  live sheet + CoinGecko values when they arrive, so nothing appears late.
- Audit of every page at 1440px: no script errors, no overflow, Index present; Events tabs
  honor the hash; Index overlay navigation and back/forward restore cleanly.
- Team portraits use per-photo focal points (`--fx`, `--fy`) so faces are centered.

## October 12 — block-built portfolio table, book-page captions

- The story's ending is now a table built from the campus blocks; all rows, header, and
  total sit inside the figure at 1440×900 and 375×812; no overflow; console clean.
- Captions top-aligned with chapter kickers. Index columns are fully clickable
  (stretched category link; inner links keep their targets).

## October 12 — editorial spread, portfolio map, campus topics

- Chose the editorial spread over full-bleed; the full-bleed code path, caption plates,
  and scrim were removed. The figure runs under the header and to the right edge.
- Portfolio map (treemap) replaces the bars; all seven districts and labels inside the
  figure at 1440×900 and 375×812, with labels adapting to district size.
- Topic tags on campus; Events lost "What we cover" and the calendar moved to Materials.
- No horizontal overflow; no console errors after a clean load.

## October 12 — Portfolio rename, copy pass, nav trim

- “The book” renamed Portfolio (`portfolio.html`, `/portfolio`); copy tightened on every page.
- About folded into Events (“What we cover”) and Join (“How membership works”);
  `/about` and `/about.html` permanently redirect to `/join#membership`.
- Phone bottom bar removed; header Index and Join remain. Story chapter rail restyled
  on a paper plate with roman numerals and a maroon progress line.
- Checked at 1440px and 375px: no overflow; no console errors after a clean load.

## October 12 — caption legibility, earlier start, Chat page

- Captions after the intro now sit on paper plates; map labels are chips. Checked over
  the dive, map, campus, and bars at 1440px and 375px.
- The story starts on the first scroll (globe turn 0–.2, dive from .08); intermediate
  stages shifted earlier to match.
- Bars: desktop shifted right of the caption plate (all seven labels within 1440px);
  phones scale the chart to 90% width and lift it above the plate.
- Chat rebuilt: channel panel plus three reasons. No overflow at 375px.

## October 12 — light story, faster pacing, page signatures

- Story recolored for paper and shortened from 640vh to 360vh (340vh on phones), with
  faster smoothing (20% per frame) and a shorter bar cascade. Scrubbed at p = 0, .46, .76, 1.
- New page elements verified at 1440px and 375px: About contents, Events calendar
  (Sep 14, Sep 17, Oct 5 in maroon; Oct 12 outlined), the book's allocation bar (live),
  the Team board and open seats, and the Join steps. No horizontal overflow; no console
  errors after a clean load.

## October 12 — v4 identity, condensed Home, and the Index

- Paper/ink/maroon/gold tokens with a `.dark` night scope for the story and Index
  overlay; Source Serif 4 restored from history; Instrument Serif removed.
- Index overlay checked: opens from the header, focus moves to Close, `aria-expanded`
  updates, and keyboard focus fills a column's maroon bar. The header switches to night
  over the story and back to paper after it.
- `portfolio.html` renders live: sheet and CoinGecko both live. Fixed a late-JSONP
  ReferenceError after a timeout.
- 1440px and 375px: no horizontal overflow; logo shown in full color on every surface.

## October 12 — v3 "Pixel Planet" scroll story and live book

- Story verified at 1440×900 and 375×812 by scrubbing p = 0, .24, .28, .46, .6, .76,
  .9, 1: globe → dive → Boston map → campus → bars. No console errors; no horizontal
  overflow at 375px.
- Book math checked against the sheet using the sheet's own prices: NAV $119,016.42,
  return +14.56%, ETH benchmark −4.14%, outperformance +19.50%, HYPE ROI +439.53%.
  All match the sheet.
- Conditional display unit checks: rank 3 shown, rank 7 hidden; negative
  outperformance hidden. Live at the time: sheet and CoinGecko both live, #1 of 16.
- Not yet verified in a real browser setting: reduced-motion stills and the no-WebGL
  fallback (code paths reviewed only), real phones, and frame time on low-end devices.
