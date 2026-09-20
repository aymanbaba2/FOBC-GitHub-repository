# Website validation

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
