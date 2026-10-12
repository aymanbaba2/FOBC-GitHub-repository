# Website validation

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
  `/about` and `/about.html` permanently redirect to `/join#membership` (Vercel and `_redirects`).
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
- `portfolio.html` renders live: sheet and CoinGecko both live, #1 of 17 (Villanova's
  leaderboard row now has a value). Fixed a late-JSONP ReferenceError after a timeout.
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

## October 12 — Brand system v2 ("Dark Institutional") redesign

- Every public page moved to the v2 tokens, Geist / Geist Mono / Instrument
  Serif, a sticky translucent header, and the new footer. Class names used by
  EVENT_GUIDE templates are unchanged; Join and RSVP payloads are untouched.
- Home rebuilt: canvas ledger field (static SVG fallback), live price tape and
  holdings from one CoinGecko request (live response verified: seven assets,
  book total rendered), facts band, Next up card, pillars, archive cards.
  GSAP and the pixel handoff were removed; reveals use IntersectionObserver.
- Browser checks at 1440px and 375px: no horizontal overflow; mobile quick nav,
  Holdings disclosure, and pocket date unchanged in behavior.
- Real-phone testing remains outstanding.

## September 19 — Vishal Karir event replacement

- Replaced the canceled September 21 session on Home and Events with Vishal
  Karir, CFA, September 24, 2026, 6:30–7:30 PM, in person at 245 Beacon Street,
  Room 205. Cancellation and Investment Committee attendance notices are present.
- Chromium checks passed at 375, 390, 1024, and 1440px without page overflow.
  Reviewed Home/mobile and Events/desktop captures. The existing typography,
  VK fallback visual, name/email form, and single submit button fit the layout.
- Verified the resolved Home link reaches the new form within public/ despite
  the Home base element; confirmed Calendar dates, timezone, and room.
- Mocked RSVP error/retry/success passed with the new exact event source.
  An isolated Apps Script mock confirmed all five routes: Vishal, Kevin,
  Solana, canceled DeFi, and Join. Existing rows are not migrated or deleted.
- Materials retains two entries and mobile preview lazy loading. The layout
  detector and diff whitespace checks passed. No live submissions were sent.
- Approved email and Telegram copy is saved in
  `announcements/vishal-karir-september-24.md`, outside the public upload.

Release dependency: update the bound Apps Script with `sheet/Code.gs`, preserving
any live spreadsheet/inbox configuration, then edit the existing deployment to
use a new version. Confirm the intended tab before publishing public/. The local
source update does not update the live deployment. No site publication, backend
deployment, or announcement sending was performed in this change.

## September 17 event rollover and RSVP

Verified locally in Chromium at 375px, 390px, 1024px, and 1440px. Google Slides
previews, portfolio prices, and the RSVP endpoint were mocked; no live form
submission was sent.

- Home and Events agree on Monday, September 21, 2026, 5:30–6:30 PM, the
  pending Boston College room, and “Putting Capital to Work: Yield Strategies
  in DeFi.” Home’s primary action leads to the event RSVP form.
- The RSVP form preserves the existing name/email payload and uses the unique
  source `Event RSVP — DeFi Yield Strategies`. `sheet/Code.gs` maps it to the
  dedicated `DeFi Yield Strategies RSVP` tab. The Apps Script must be versioned
  and redeployed before the public site is updated.
- The Google Calendar URL carries the correct title, local date/time,
  `America/New_York` timezone, pending location, and description.
- Solana Across Campuses no longer appears in Upcoming. Its September 17 deck,
  “Blockchain as Financial Infrastructure,” is first in Materials and in Home’s
  latest-meeting link.
- Materials has two newest-first entries. The new Slides preview loads when the
  Materials view opens on desktop and only when its disclosure opens on mobile;
  the direct resource remains usable without JavaScript.
- Responsive overflow, Home/Events synchronization, mobile and desktop layouts,
  no-JavaScript materials access, JavaScript syntax, and diff whitespace pass.
  The layout detector returned no findings.

The connected Drive account can read the Solana deck. Anonymous access remains
a signed-out browser check before release. Nothing was published or submitted.

## Current mobile pocket guide — September 15, 2026

Verified locally in Chromium with mocked prices, Google Slides preview content,
and Apps Script responses. No live registrations were sent.

- All eight page templates checked at 375×844 and 390×844.
- Home additionally checked at 320×667, 667×375 landscape, 767×844, and 768×900.
- Desktop baseline: eight templates at 1024×900 and 1440×900, using equivalent
  loaded portfolio prices and reduced motion. All 16 geometry comparisons and
  all 16 PNG screenshots were identical before and after the mobile redesign.
- Mobile Home has no pixel overlay, spacer, scroll cue, or event translation.
  The event title is visible above bottom navigation in the first 390×844 viewport.
- Bottom navigation has four labeled destinations, correct Events/Materials hash
  state, and browser back/forward support. Editing a form field hides the bar;
  leaving the field restores it. Safe-area insets and bottom content padding are
  present; physical keyboard/browser chrome behavior remains a device check.
- Holdings stay collapsed without triggering a request, then load once on first
  expansion. All seven assets, total, long values, failures, and repeated expansion
  were checked. Desktop loading remains deferred near view.
- Without JavaScript, semantic holdings rows retain names and quantities,
  biographies stay expanded, and navigation and resource links remain available.
- Materials keep direct slides, recording, transcript, and folder links.
  Mobile preview loads only on expansion; desktop preview loads on tab activation.
  Direct hash navigation and keyboard tab switching pass.
- Join required-field validation, mocked failure/retry, success, and
  `full_time: "yes"` pass. Field names and endpoint remain unchanged.
- Breakpoint resizing, one desktop pixel layer / zero mobile layers, reduced
  motion, enlarged text, failed animation script, and page overflow checks pass.
- Independent visual review accepted the composition and flagged one Materials
  focus-order issue. Details/resources now precede the disclosure/preview in HTML;
  named desktop grid areas retain the existing visual arrangement.
  Final review approved the fix with no outstanding material findings. Keyboard
  traversal passed slides → recording → transcript → folder → preview → iframe;
  the affected desktop geometry remained unchanged at 1024px and 1440px.

The layout detector returned no findings. Supporting test captures are local
artifacts, not part of the public upload.

## Content and deployment boundaries

`public/` remains the only maintained and deployable website. No duplicate
mobile site, mobile URL, packaging step, new dependency, or backend was introduced.
The new mobile stylesheet and enhancement script total approximately 4.6KB gzip;
the stylesheet applies only below 768px.

The September 14 Drive folder and its Slides, MP3, and DOCX files were verified
through the connected account. Anonymous public access was not verified. Test the
folder and every resource while signed out before publishing. New meeting folders
require a manual website entry; there is no automatic Drive synchronization.

Backend source, documentation, and club materials remain outside `public/`.
Local-file testing cannot verify Cloudflare extensionless routes, redirect rules,
custom domains, or HTTP 404 behavior. Validate those on a preview deployment.

## Release checks still required

- Review Home and destination pages on an actual phone, including iOS Safari:
  safe areas, browser chrome, keyboard transitions, rotation, tap targets,
  disclosure scrolling, and bottom navigation.
- Check resource permissions and real Slides rendering while signed out.
- Measure production performance on a throttled mobile connection. Previous Home
  transfer was approximately 226KB gzip before this change, excluding deferred
  imagery/data; this is not a current production benchmark. Targets remain
  LCP ≤2.5s, CLS ≤0.1, and initial compressed transfer below 350KB.
- Verify preview deployment routes and the final event details before release.

Nothing was published, pushed, committed, or redeployed. Follow
[DEPLOYMENT.md](DEPLOYMENT.md) for the separate publication step.

## October 12 — audited Vercel production release

Published through PR #1 (merge `467779e`) after the local audit and a successful
protected Vercel preview. Production deployment and custom-domain route checks
passed; full release evidence is in VERCEL_DEPLOYMENT.md and
RELEASE_AUDIT_2026-10-12.md. The earlier historical statements that nothing was
published refer to those individual validation entries, not this release.

Corrected secondary-text contrast, mobile no-script navigation, Index modal
background isolation and cache restoration, and native Materials/Upcoming hash
targets. Apps Script and Join payload code remain unchanged. Physical-phone and
throttled Core Web Vitals checks remain follow-ups.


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
